import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";

/**
 * Find the nearest mapped ancestor rig link for a rigid external node and
 * express the node's world transform in that link's rest frame.
 */
export function findExternalCarrierLink(
  nodeIndex: number,
  parentByIndex: readonly (number | undefined)[],
  nodeToLink: ReadonlyMap<number, string>,
  world: number[],
  rigWorldMatrices: ReadonlyMap<string, number[]>,
): { readonly link: string; readonly local: number[] } | null {
  let current: number | undefined = nodeIndex;
  while (current !== undefined) {
    const link: string | undefined = nodeToLink.get(current);
    if (link !== undefined) {
      const rigMat: number[] | undefined = rigWorldMatrices.get(link);
      const inv: number[] | null = rigMat
        ? AutoMovieGeometryMatrix4.invert(rigMat)
        : null;
      if (inv) {
        return {
          link,
          local: AutoMovieGeometryMatrix4.multiply(inv, world),
        };
      }
    }
    current = parentByIndex[current];
  }
  return null;
}
