import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/**
 * Check whether two conic-loft families can safely share one
 * `IHumanConicLoftResolver`.
 *
 * `humanConicLoftResolver` reads only `knots`, `values`, `layout`, and
 * `curvatureMatch`, ignoring `reliefs`, `tips`, `turn`, and `pitch`. Strict
 * reference equality on those four fields guarantees bit-identical resolved
 * sections with zero deep scan and automatically excludes families whose
 * `values` were cloned and modified by root registration or mirroring.
 */
export function canShareHumanConicLoftResolver(
  source: Pick<
    IAutoMovieHumanConicLoft.IFamily,
    "knots" | "values" | "layout" | "curvatureMatch"
  >,
  target: Pick<
    IAutoMovieHumanConicLoft.IFamily,
    "knots" | "values" | "layout" | "curvatureMatch"
  >,
): boolean {
  return (
    source.knots === target.knots &&
    source.values === target.values &&
    source.layout === target.layout &&
    source.curvatureMatch === target.curvatureMatch
  );
}
