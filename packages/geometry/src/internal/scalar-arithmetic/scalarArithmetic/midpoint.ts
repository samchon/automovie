/**
 * Return the midpoint of two values.
 *
 * Uses `(left + right) / 2` unless that sum overflows, which happens only for a
 * same-sign pair beyond half the largest double.
 */
export function midpoint(left: number, right: number): number {
  const half: number = Number.MAX_VALUE / 2;
  const overflows: boolean =
    (left > half && right > half) || (left < -half && right < -half);
  return overflows ? left + (right - left) / 2 : (left + right) / 2;
}
