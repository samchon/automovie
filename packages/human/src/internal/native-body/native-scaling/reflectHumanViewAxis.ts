import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

/**
 * Reflect a loft section-axis and its analytic 2-jets across the bilateral
 * median plane `z = 0` while preserving right-handed chart orientation.
 *
 * Mathematical basis (`Derived` isometric involution):
 * - Under `M = diag(1, 1, -1)`, origins and `u` transform as `(x, y, -z)`,
 *   while `v` transforms as `(-x, -y, z) = -M v` so the right-handed triad
 *   `(u, v, t)` keeps positive determinant `det = +1` across the reflection.
 * - Because `M` is linear and station-independent, first and second station
 *   derivatives transform identically. Applying `reflectHumanViewAxis` twice
 *   recovers the original axis and jets exactly (involution).
 */
export function reflectHumanViewAxis(
  axis: IAutoMovieViewAxis.IAxis,
): IAutoMovieViewAxis.IAxis {
  function flip(
    p: AutoMovieVector3Tuple,
    sign: number,
  ): AutoMovieVector3Tuple {
    return [sign * p[0], sign * p[1], -sign * p[2]];
  }
  function reflectFrame(
    p: IAutoMovieLoftSectionFrame,
  ): IAutoMovieLoftSectionFrame {
    return {
      origin: flip(p.origin, 1),
      u: flip(p.u, 1),
      v: flip(p.v, -1),
    };
  }
  return {
    at: (s: number): IAutoMovieLoftSectionFrame => reflectFrame(axis.at(s)),
    jet: (
      s: number,
      p: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
    ): IAutoMovieViewAxisJet.IJet | null => {
      const j: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(s, p) ?? null;
      return j === null
        ? null
        : {
            value: reflectFrame(j.value),
            first: reflectFrame(j.first),
            second: reflectFrame(j.second),
          };
    },
  };
}
