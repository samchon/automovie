/**
 * Shift each orthant block in two stages, keeping large values positive.
 *
 * A block with a nonpositive entry is lifted to zero and then by the target;
 * a positive block below the target is lifted so its minimum reaches it. The
 * target is the larger of 1 and a tenth of the mean positive part.
 *
 * @param values The vector shifted in place.
 * @param start The first orthant entry; earlier entries stay unchanged.
 */
export function shiftQuadraticInterior(
  values: Float64Array,
  start: number,
): void {
  if (start === values.length) return;
  let minimum: number = Infinity;
  let positive: number = 0;
  for (let at: number = start; at < values.length; at++) {
    minimum = Math.min(minimum, values[at]!);
    positive += Math.max(0, values[at]!);
  }
  const target: number = Math.max(
    1,
    (0.1 * positive) / (values.length - start),
  );
  if (minimum <= 0) {
    for (let at: number = start; at < values.length; at++)
      values[at] -= minimum;
    for (let at: number = start; at < values.length; at++) values[at] += target;
  } else if (minimum < target)
    for (let at: number = start; at < values.length; at++)
      values[at] += target - minimum;
}
