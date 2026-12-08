/**
 * Admit stable nonblank identities within a population of owned records.
 */
export function requireUniqueEnvironmentIds<Value>(
  values: readonly Value[],
  key: (value: Value) => string,
  label: string,
): void {
  const ids: Set<string> = new Set();
  for (const value of values) {
    const id: string = key(value);
    if (id.trim().length === 0 || ids.has(id))
      throw new Error(`$input.${label}: invalid or duplicate id "${id}"`);
    ids.add(id);
  }
}
