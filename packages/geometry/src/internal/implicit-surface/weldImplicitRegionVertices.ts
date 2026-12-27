import { prepareSeamWeld } from "../mesh-topology/prepareSeamWeld";

/** The number of the place at which each rest vertex stands, one for all copies along a seam. */
export function weldImplicitRegionVertices(
  positions: ArrayLike<number>,
  count: number,
): Int32Array {
  const numberOf = prepareSeamWeld(count);
  return Int32Array.from({ length: count }, (_, vertex: number): number =>
    numberOf(
      positions[3 * vertex]!,
      positions[3 * vertex + 1]!,
      positions[3 * vertex + 2]!,
    ),
  );
}
