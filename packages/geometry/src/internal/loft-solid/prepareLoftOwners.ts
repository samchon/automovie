import type { ILoftComposition } from "./ILoftComposition";

/** Attribute repeated leaves in the same frame to their first occurrence. */
export function prepareLoftOwners(
  placed: readonly ILoftComposition.IPart[],
): (part: ILoftComposition.IPart) => number {
  // Parts of one name stand at several places, and one solid may stand under several names.
  const placedBySolid: Map<ILoftComposition.IPart["solid"], number[]> = new Map();
  for (let i: number = 0; i < placed.length; ++i) {
    const solid = placed[i]!.solid;
    const bucket: number[] | undefined = placedBySolid.get(solid);
    if (bucket === undefined) placedBySolid.set(solid, [i]);
    else bucket.push(i);
  }
  const placeOf = ({ name, solid, frame }: ILoftComposition.IPart): number => {
    const bucket: number[] | undefined = placedBySolid.get(solid);
    if (bucket !== undefined)
      for (let i: number = 0; i < bucket.length; ++i) {
        const idx: number = bucket[i]!;
        const other: ILoftComposition.IPart = placed[idx]!;
        if (other.name === name && other.frame === frame) return idx;
      }
    return -1;
  };
  return placeOf;
}
