import type { IHit } from "./IHit";

/**
 * The earlier of two contacts, the first on a tie.
 */
export function earlier(
  best: IHit | null,
  hit: IHit | null,
): IHit | null {
  return hit !== null && (best === null || hit.time < best.time) ? hit : best;
}
