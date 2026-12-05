/**
 * Reduce `value` modulo a positive `period` into [0, period).
 *
 * Computes the remainder once, so an already reduced value stays bit-identical.
 * Negative zero becomes positive zero.
 */
export function positiveModulo(value: number, period: number): number {
  const remainder: number = value % period;
  const normalized: number = remainder + period * Number(remainder < 0);
  return normalized === period ? 0 : normalized;
}
