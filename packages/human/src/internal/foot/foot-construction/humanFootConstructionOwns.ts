/** Whether a chain belongs to a foot. */
export function humanFootConstructionOwns(name: string): boolean {
  return OWNED.test(name);
}

/**
 * Chains a foot owns.
 */
const OWNED: RegExp = /^(foot|forefoot|toe)\./;
