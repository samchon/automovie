import type { IAutoMovieDetailedMeshRayHit } from "@automovie/interface";

/**
 * Signed skin crossings along one ray from its hits in distance order: +1 for
 * each inner side the ray leaves through and -1 for each outer side it enters.
 *
 * Hits within 1e-9 m of the first of a run are one crossing, which takes the
 * side most of them show and counts nothing when they balance. A ray through
 * a shared edge or corner so counts once, and one grazing a fold counts
 * nothing. Over closed skin wound outward, the total from a point is its
 * winding number whichever way the ray points.
 */
export function countGarmentCrossings(
  hits: readonly IAutoMovieDetailedMeshRayHit[],
): number {
  if (hits.length === 0) return 0;
  let total: number = 0;
  let end: number = hits[0]!.distance + 1e-9;
  let sum: number = hits[0]!.frontFacing ? -1 : 1;
  for (let i: number = 1; i < hits.length; ++i) {
    const hit: IAutoMovieDetailedMeshRayHit = hits[i]!;
    const distance: number = hit.distance;
    if (distance > end) {
      total += Math.sign(sum);
      end = distance + 1e-9;
      sum = 0;
    }
    sum += hit.frontFacing ? -1 : 1;
  }
  return total + Math.sign(sum);
}
