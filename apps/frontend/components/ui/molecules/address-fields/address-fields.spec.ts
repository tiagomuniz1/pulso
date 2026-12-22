import { z } from 'zod'
import { EMPTY_ADDRESS, addressSchema, validateOptionalAddress, zipCodeRegex } from './address-fields'

/**
 * `hasAnyAddressValue` e `toAddressInput` saíram daqui: a normalização passou
 * para o `@app/shared` quando o app ganhou o mesmo formulário, e quem a
 * cobre agora é `packages/shared/src/utils/address-form.util.spec.ts`. O que
 * fica neste arquivo é a camada zod, que é da web.
 */

const filled = {
  street: 'Rua das Flores Exemplo',
  number: '05',
  complement: 'Loteamento Campestre',
  neighborhood: 'Centro',
  city: 'Cidade Exemplo',
  state: 'PB',
  zipCode: '01000-000',
  country: 'BR',
}

function collectIssues(address: Record<string, string> | undefined) {
  const issues: z.ZodIssue[] = []
  const ctx = { addIssue: (issue: z.ZodIssue) => issues.push(issue) } as unknown as z.RefinementCtx
  validateOptionalAddress(address, ctx)
  return issues
}

describe('zipCodeRegex', () => {
  it('accepts the masked format only', () => {
    expect(zipCodeRegex.test('01000-000')).toBe(true)
    expect(zipCodeRegex.test('01000000')).toBe(false)
    expect(zipCodeRegex.test('01000-0000')).toBe(false)
  })
})

describe('addressSchema', () => {
  it('uppercases the state', () => {
    expect(addressSchema.parse({ ...filled, state: 'pb' }).state).toBe('PB')
  })

  it('rejects a state with more than two characters', () => {
    expect(addressSchema.safeParse({ ...filled, state: 'PBA' }).success).toBe(false)
  })

  it('accepts an empty complement', () => {
    expect(addressSchema.safeParse({ ...filled, complement: '' }).success).toBe(true)
  })
})

describe('validateOptionalAddress', () => {
  it('reports nothing when the block was never touched', () => {
    expect(collectIssues(undefined)).toEqual([])
    expect(collectIssues({ ...EMPTY_ADDRESS })).toEqual([])
  })

  it('reports nothing for a complete address', () => {
    expect(collectIssues(filled)).toEqual([])
  })

  it('anchors each issue under the address path', () => {
    const issues = collectIssues({ ...EMPTY_ADDRESS, street: 'Rua São José' })

    expect(issues.length).toBeGreaterThan(0)
    expect(issues.every((issue) => issue.path[0] === 'address')).toBe(true)
    expect(issues.map((issue) => issue.path[1])).toEqual(
      expect.arrayContaining(['number', 'neighborhood', 'city', 'state', 'zipCode']),
    )
  })

  it('does not demand a country — it defaults to BR', () => {
    const { country, ...withoutCountry } = filled
    expect(collectIssues(withoutCountry)).toEqual([])
  })

  it('flags an unmasked zip code', () => {
    const issues = collectIssues({ ...filled, zipCode: '01000000' })
    expect(issues).toHaveLength(1)
    expect(issues[0].path).toEqual(['address', 'zipCode'])
  })
})

