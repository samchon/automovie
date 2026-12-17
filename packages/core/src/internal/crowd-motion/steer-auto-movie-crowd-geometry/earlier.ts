import type { IHit as ISteerAutoMovieCrowdGeometryHit } from "./IHit";

/**
 * The earlier of two contacts, the first on a tie.
 */
export function earlier(
  best: ISteerAutoMovieCrowdGeometryHit | null,
  hit: ISteerAutoMovieCrowdGeometryHit | null,
): ISteerAutoMovieCrowdGeometryHit | null {
  return hit !== null && (best === null || hit.time < best.time) ? hit : best;
}
