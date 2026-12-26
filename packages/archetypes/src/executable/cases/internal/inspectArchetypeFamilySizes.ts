import type { IArchetypeFamily } from "./IArchetypeFamily";

/**
 * A family hands every size that its author states to its draw as stated,
 * also a senseless one and one that only another kind of the family has. The
 * draw judges it, so a producer neither swallows a size nor stops at one.
 *
 * @param kinds The other kinds of the same family.
 * @returns One line per finding; empty when the family holds.
 */
export function inspectArchetypeFamilySizes(
  family: IArchetypeFamily,
  kinds: readonly IArchetypeFamily[],
): string[] {
  const findings: string[] = [];
  for (const [dimension, { minimum, maximum }] of kinds.flatMap(({ BANDS }) => Object.entries(BANDS)).concat(
    Object.entries(family.BANDS),
  ))
    for (const value of [0, -1, minimum - 0.5, 2 * maximum + 1]) {
      const { fixed } = family.create({ [dimension]: value }, 1).draw;
      if (fixed?.[dimension] !== value)
        findings.push(`${dimension} at ${value} reaches the draw as ${fixed?.[dimension]}`);
    }
  return [...new Set(findings)];
}
