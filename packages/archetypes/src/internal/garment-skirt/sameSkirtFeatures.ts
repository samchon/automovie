import type { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";

/**
 * Several primitive pairs can report the same edge and vertex in
 * different orders or multiplicities. Preserve every pressure candidate
 * for the solve, comparing only distinct features for a secant restart.
 */
export function sameSkirtFeatures(
  active: readonly Contact.ISupport[],
  previous: readonly Contact.ISupport[],
): boolean {
  function mask({ weights }: Contact.IPoint): number {
    return (weights[0] > 0 ? 1 : 0) +
      (weights[1] > 0 ? 2 : 0) +
      (weights[2] > 0 ? 4 : 0);
  }
  function key({ cloth, wearer }: Contact.ISupport): string {
    return `${cloth.face}:${mask(cloth)}:${wearer.face}:${mask(wearer)}`;
  }
  const a: Set<string> = new Set(active.map(key));
  const b: Set<string> = new Set(previous.map(key));
  if (a.size !== b.size) return false;
  for (const feature of a) if (!b.has(feature)) return false;
  return true;
}
