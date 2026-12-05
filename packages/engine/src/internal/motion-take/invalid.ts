/**
 * Refuse one malformed field at its persisted address.
 */
export function invalid(path: string, expectation: string): never {
  throw new Error(`take-schema: ${path} ${expectation}`);
}
