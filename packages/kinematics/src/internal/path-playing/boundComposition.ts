import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Greatest error of the cubic that takes value and rate of a cubic of a cubic at both
 * ends of a span.
 *
 * It is `h⁴ / 384` times the greatest fourth derivative, and that of `p(s(t))` follows
 * from the chain rule: `6 p‴ s′² s″ + p″ (3 s″² + 4 s′ s‴)`. The bound holds for the length
 * of the vector, because the error is an average of the fourth derivative with weights of
 * one sign.
 *
 * @param seconds Length of the span.
 * @param way Greatest sizes of the second and the third derivative of the way.
 * @param pace Greatest sizes of the first, the second and the third one of the progress.
 */
export function boundComposition(
  seconds: number,
  [way2, way3]: readonly [number, number],
  [pace1, pace2, pace3]: readonly [number, number, number],
): number {
  return (AutoMovieGeometryMath.pow(seconds, 4) /
    384) *
    (6 * way3 * pace1 * pace1 * pace2 +
    way2 * (3 * pace2 * pace2 +
    4 * pace1 * pace3));
}
