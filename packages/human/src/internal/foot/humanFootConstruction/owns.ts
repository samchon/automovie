export function owns(name: string): boolean {
  return OWNED.test(name);
}

/*
 * Chains a foot owns.
 */
const OWNED: RegExp = /^(foot|forefoot|toe)\./;
