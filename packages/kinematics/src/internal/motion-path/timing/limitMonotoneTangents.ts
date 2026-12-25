import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Limit a timed trajectory's knot tangents so no moving cubic runs back along its
 * chord.
 *
 * For each moving interval with chord velocity c, a knot tangent that points
 * back against c first loses its component along c, as Fritsch and Carlson set
 * a tangent whose sign differs from the chord's to zero; alpha and beta are
 * then the end tangents' projections on c over |c|^2, both at least 0. Their
 * sufficient region for a monotone cubic Hermite (SIAM J Numer Anal 17:238,
 * 1980), 2 alpha + beta <= 3 and alpha + 2 beta <= 3, scales both tangents by
 * the largest factor that meets it. A knot shared by two intervals takes the
 * smaller scale. Without the limit, a cubic leaving a hold toward a fast next
 * knot dips backward before it goes on, and a last interval whose end tangent
 * an earlier fast interval tipped backward overshoots its end; within this
 * region its leading term out of the hold points along the chord, so the
 * hold's facing is the motion's.
 *
 * @param times Seconds of the knots.
 * @param points Places of the knots.
 * @param held Whether each interval holds still.
 * @param tangents Rates at the knots, metres per second.
 * @returns The limited rates.
 */
export function limitMonotoneTangents(
  times: readonly number[],
  points: readonly IAutoMovieVector3[],
  held: readonly boolean[],
  tangents: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  const limited: IAutoMovieVector3[] = [...tangents];
  const limit: number[] = points.map((): number => 1);
  for (let i: number = 0; i + 1 < points.length; i++) {
    if (held[i]) continue;
    const c: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.subtract(points[i + 1]!, points[i]!),
      1 / (times[i + 1]! - times[i]!),
    );
    const squared: number = AutoMovieGeometryVector3.dot(c, c);
    if (squared <= 0) continue;
    // A tangent pointing back along the chord loses that component.
    for (const k of [i, i + 1]) {
      const along: number =
        AutoMovieGeometryVector3.dot(limited[k]!, c) / squared;
      if (along < 0)
        limited[k] = AutoMovieGeometryVector3.subtract(
          limited[k]!,
          AutoMovieGeometryVector3.scale(c, along),
        );
    }
    // Clamp tiny negative floating-point rounding residuals from the orthogonal
    // projection above to 0 so `3 / (2 * alpha + beta)` never divides by `-eps`
    // and flips `scale` to `-1e16`.
    const alpha: number = Math.max(
      0,
      AutoMovieGeometryVector3.dot(limited[i]!, c) / squared,
    );
    const beta: number = Math.max(
      0,
      AutoMovieGeometryVector3.dot(limited[i + 1]!, c) / squared,
    );
    const denomA: number = 2 * alpha + beta;
    const denomB: number = alpha + 2 * beta;
    const scale: number = Math.min(
      1,
      denomA > 0 ? 3 / denomA : 1,
      denomB > 0 ? 3 / denomB : 1,
    );
    limit[i] = Math.min(limit[i]!, scale);
    limit[i + 1] = Math.min(limit[i + 1]!, scale);
  }
  return limited.map(
    (tangent: IAutoMovieVector3, i: number): IAutoMovieVector3 =>
      limit[i]! < 1
        ? AutoMovieGeometryVector3.scale(tangent, limit[i]!)
        : tangent,
  );
}
