import type { IAutoMovieModelProducts } from "@automovie/interface";

/** One statement of all members that several state for one rig, or none where nobody states any. */
export function joinStatedRigs(
  rigs: readonly IAutoMovieModelProducts.IStatedRig[],
): IAutoMovieModelProducts.IStatedRig | null {
  if (rigs.length < 2) return rigs[0] ?? null;
  const members: Map<string, unknown[]> = new Map();
  for (const rig of rigs)
    for (const [member, rows] of Object.entries({ ...rig }))
      if (rows) members.set(member, [...(members.get(member) ?? []), ...rows]);
  // Every member of the type is a list.
  return Object.fromEntries(members) as IAutoMovieModelProducts.IStatedRig;
}
