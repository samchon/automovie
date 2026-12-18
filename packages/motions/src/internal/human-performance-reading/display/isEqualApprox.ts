/**
 * Whether two seconds are one time.
 *
 * Godot's `Math::is_equal_approx(double, double)`: equal outright, or apart by
 * less than `CMP_EPSILON` (0.00001) of the left value's size, and never less
 * than `CMP_EPSILON` itself.
 *
 * @param left The time already placed.
 * @param right The time set over it.
 */
export function isEqualApprox(left: number, right: number): boolean {
  if (left === right) return true;
  const tolerance: number = Math.max(CMP_EPSILON * Math.abs(left), CMP_EPSILON);
  return Math.abs(left - right) < tolerance;
}

/** Godot's `CMP_EPSILON` (`core/math/math_defs.h`). */
const CMP_EPSILON: number = 0.00001;
