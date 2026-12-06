/**
 * The trajectory's cubic through its solved knots, bound outside the construction
 * scope so no posture, FK or ROM state is reachable from it: the knot
 * interval clamped to the span, and Catmull-Rom cubic coefficients through the
 * last observable interval. A span of no length has
 * one place, held at every second.
 * Parameter knots: The hips' place at each knot, metres along the heading.
 * Parameter count: The intervals between the knots.
 * Parameter dt: The knots' spacing, seconds.
 * Parameter start: The span's first second.
 * Parameter cut: The last observable second if the span is clipped.
 * Returns: The place at a second.
 */
export function interpolate(
  knots: readonly number[],
  count: number,
  dt: number,
  start: number,
  cut: number | undefined,
): (t: number) => number {
  if (dt === 0) {
    const held: number = knots[count]!;
    return (): number => held;
  }
  const lastInterval: number =
    cut === undefined
      ? count - 1
      : Math.min(count - 1, Math.max(0, Math.floor((cut - start) / dt)));
  const coefficients: Float64Array = new Float64Array(3 * (lastInterval + 1));
  let left: number = (knots[1]! - knots[0]!) / 2;
  for (let i: number = 0; i <= lastInterval; i++) {
    const right: number = (knots[Math.min(count, i + 2)]! - knots[i]!) / 2;
    const delta: number = knots[i + 1]! - knots[i]!;
    coefficients[3 * i] = left;
    coefficients[3 * i + 1] = 3 * delta - 2 * left - right;
    coefficients[3 * i + 2] = left + right - 2 * delta;
    left = right;
  }
  return (t: number): number => {
    const x: number = Math.min(count, Math.max(0, (t - start) / dt));
    const i: number = Math.min(count - 1, Math.floor(x));
    const s: number = x - i;
    if (s === 0) return knots[i]!;
    if (s === 1) return knots[i + 1]!;
    const offset: number = 3 * i;
    return knots[i]! + s * (
      coefficients[offset]! + s * (
        coefficients[offset + 1]! + s * coefficients[offset + 2]!
      )
    );
  };
}
