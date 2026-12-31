import type { IAutoMovieRigSiteOnLoose } from "@automovie/interface";

/** Keep only the contributing corners, in triangle order. */
export function carryingShares(
  triangles: Uint32Array,
  start: number,
  shares: ArrayLike<number>,
): readonly IAutoMovieRigSiteOnLoose.IPoint[] {
  const result: IAutoMovieRigSiteOnLoose.IPoint[] = [];
  for (let corner: number = 0; corner < 3; ++corner) {
    const weight: number = shares[corner]!;
    if (weight > 0) result.push({ index: triangles[start + corner]!, weight });
  }
  return result;
}
