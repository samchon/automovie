/**
 * Tell by how much every way through both ends of a piece passes a limit of its speed or its
 * acceleration, or 0 where another way through them may keep it.
 *
 * The values and the rates at both ends give means that no way between them can change. For a
 * speed it is the way over the time. For an acceleration there are two, whose weight falls from
 * the begin to the end or rises: `2 (q1 - q0 - v0 h) / h^2` and `2 (v1 h - q1 + q0) / h^2`. The
 * weights are positive and sum to 1, so somewhere the way has at least such a mean. In the
 * coefficients of the cubic through both ends nothing is divided by the time.
 *
 * What is passed for certain needs more time. What only the cubic passes needs a further knot.
 *
 * @param rates Coefficients of the speed for the first order, of the acceleration for the second.
 * @param seconds Length of the piece.
 */
export function certainExcess(
  rates: Float64Array,
  seconds: number,
  order: 1 | 2,
  limit: number,
): number {
  const [first, slope, bend]: readonly [number, number, number] = [
    rates[0]!,
    rates[1]! * seconds,
    rates[2]! * seconds * seconds,
  ];
  const means: readonly number[] = order === 1
    ? [first + slope / 2 + bend / 3]
    : [first + slope / 3, first + (2 * slope) / 3];
  return Math.max(0, Math.max(...means.map(Math.abs)) - limit);
}
