import { positiveModulo } from "./positiveModulo";

/**
 * Add `offset` to `value` modulo a positive `period`.
 *
 * Reduces both operands first, so a zero or whole-period offset leaves a
 * reduced phase unchanged. A sum that would overflow subtracts the remaining
 * period instead.
 */
export function addPositiveModulo(
  value: number,
  offset: number,
  period: number,
): number {
  const left: number =
    value >= 0 && value < period ? value + 0 : positiveModulo(value, period);
  const right: number =
    offset >= 0 && offset < period ? offset + 0 : positiveModulo(offset, period);
  const sum: number = left + right;
  if (sum < period) return sum;
  // On overflow the larger phase is at least half the period. Its complement
  // is exact by Sterbenz and smaller than the other phase.
  if (sum === Infinity)
    return left >= right ? right - (period - left) : left - (period - right);
  // Each operand is below the period, so at most one turn remains to remove.
  return sum - period;
}
