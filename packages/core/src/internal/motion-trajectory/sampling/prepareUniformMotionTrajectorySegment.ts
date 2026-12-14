/**
 * Prepare the lower index of the fixed-grid interval around a time.
 *
 * The knots stand at `start + k h`, except a last knot that ends early. The
 * index starts from the closed form `floor((t - start) / h)`, as a uniform
 * clock turns a time into a frame (OpenTimelineIO 363d71e,
 * `src/opentime/rationalTime.h`, `RationalTime::value_rescaled_to` and
 * `RationalTime::floor`). Exact comparisons with the neighbouring knots then
 * correct its rounding, so the result is the binary search's: the largest
 * interior knot at or before `t`, the following interval at an exact knot
 * (Godot `Span<T>::bisect` with `p_before = false`), and the first interval
 * before the first knot or for NaN. Each read compares at most a few knots,
 * whatever the knot count.
 */
export function prepareUniformMotionTrajectorySegment(
  start: number,
  h: number,
  times: readonly number[],
): (t: number) => number {
  const final: number = times.length - 2;
  return (t: number): number => {
    const guess: number = (t - start) / h;
    let index: number = guess >= final
      ? final
      : guess > 0
        ? Math.floor(guess)
        : 0;
    while (index < final && times[index + 1]! <= t) ++index;
    while (index > 0 && times[index]! > t) --index;
    return index;
  };
}
