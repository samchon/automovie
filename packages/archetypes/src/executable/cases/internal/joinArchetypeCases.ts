import type { IArchetypeCase } from "../IArchetypeCase";

/**
 * Families of cases in one record.
 *
 * A name two families share would drop the earlier case unseen, so it throws.
 */
export function joinArchetypeCases(
  families: readonly Readonly<Record<string, IArchetypeCase>>[],
): Readonly<Record<string, IArchetypeCase>> {
  const joined: Record<string, IArchetypeCase> = {};
  for (const family of families)
    for (const [name, one] of Object.entries(family)) {
      if (name in joined) throw new Error(`Two archetype cases are named "${name}".`);
      joined[name] = one;
    }
  return joined;
}
