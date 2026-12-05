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
  const left: number = positiveModulo(value, period);
  const right: number = positiveModulo(offset, period);
  // The sum overflows exactly when right exceeds the room above left.
  const overflows: boolean = right > Number.MAX_VALUE - left;
  return positiveModulo(
    overflows ? left - (period - right) : left + right,
    period,
  );
}
