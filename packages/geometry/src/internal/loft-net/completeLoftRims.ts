import type { ILoftSkinNet } from "./ILoftSkinNet";

/**
 * Keep complete arc length correspondences. A closed rim stands on its own.
 * Open pieces on the same two skins share the motion of the junction.
 * Pinning just the measured pieces while the others slide folds the rows
 * between them. Leave all their crossings to the joint spread in that case.
 */
export function completeLoftRims<Rim extends Pick<ILoftSkinNet.IRim, "order" | "closed">>(
  rims: readonly Rim[], crossings: readonly ILoftSkinNet.ICrossing[],
): readonly Rim[] {
  if (!rims.some((rim) => !rim.closed)) return rims;
  const covered = new Uint8Array(crossings.length);
  for (const { order } of rims) for (const i of order) covered[i] = 1;
  const pair = ({ on }: ILoftSkinNet.ICrossing): string => {
    const a: number = on[0]!.part;
    const b: number = on[1]!.part;
    return a < b ? `${a},${b}` : `${b},${a}`;
  };
  const partial = new Set<string>();
  for (const [i, crossing] of crossings.entries())
    if (!covered[i] && crossing.meets && crossing.comes) partial.add(pair(crossing));
  if (!partial.size) return rims;
  return rims.filter(({ order, closed }) => {
    if (closed) return true;
    // A three-part end has no bearing. Take the pair from the first ordinary crossing.
    for (const i of order) {
      const crossing = crossings[i]!;
      if (crossing.comes) return !partial.has(pair(crossing));
    }
    return false;
  });
}
