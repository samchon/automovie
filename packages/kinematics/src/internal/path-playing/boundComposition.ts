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
  // Differentiate on the unit interval. The duration to the fourth
  // power can vanish even when the interpolation error is large.
  if (pace2 === 0 && pace3 === 0) return 0;
  const speed = pace1 * seconds;
  const bend = pace2 * seconds * seconds;
  const jerk = pace3 * seconds * seconds * seconds;
  return (6 * (way3 * speed * speed * bend) +
    3 * (way2 * bend * bend) + 4 * (way2 * speed * jerk)) / 384;
}
