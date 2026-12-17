import type { IAutoMovieResolvedBone } from "@automovie/interface";

/**
 * Two joints' middle along z, metres.
 */
export function middle(
  a: IAutoMovieResolvedBone,
  b: IAutoMovieResolvedBone,
): number {
  return (a.worldPosition.z + b.worldPosition.z) / 2;
}
