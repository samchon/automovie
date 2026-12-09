import type { IHumanCurvatureMatchParams } from "./IHumanCurvatureMatchParams";

/**
 * Reflect a curvature-match anchor across the bilateral symmetry plane of a
 * closed `anchorCount`-anchor conic section while preserving its axial window.
 *
 * Mathematical basis (`Derived`):
 * - Under lateral reflection `v -> -v`, anchor indices on a cyclic layout of
 *   `K` anchors reverse via `k' = (K - k) mod K`, which is an involution
 *   (`mirror(mirror(k)) = k`) fixing `k = 0` and (for even `K`) `k = K / 2`.
 */
export function mirrorHumanCurvatureMatch(
  params: IHumanCurvatureMatchParams,
  anchorCount: number,
): IHumanCurvatureMatchParams {
  if (!Number.isInteger(anchorCount) || anchorCount < 2)
    throw new Error(
      "curvature match mirroring requires an integer anchorCount of at least 2",
    );
  if (
    !Number.isInteger(params.anchor) ||
    params.anchor < 0 ||
    params.anchor >= anchorCount
  )
    throw new Error(
      "curvature match anchor must lie in [0, anchorCount - 1]",
    );
  return {
    ...params,
    anchor: (anchorCount - params.anchor) % anchorCount,
  };
}
