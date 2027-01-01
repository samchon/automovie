/**
 * The second of a knot in a pass of a curve that comes again.
 *
 * Whoever compares seconds of knots calls this, so that all get the same bits. Another
 * order of the same sum may differ in the last one, and would put an event on the wrong
 * side.
 *
 * @param pass Number of the pass, 0 for the first.
 */
export function curveKnotSecond(
  times: Float64Array,
  knot: number,
  pass: number,
): number {
  const shift: number = pass === 0 ? 0 : pass * (times[times.length - 1]! - times[0]!);
  return times[knot]! + shift;
}
