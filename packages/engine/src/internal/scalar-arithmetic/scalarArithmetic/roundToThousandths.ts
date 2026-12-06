/**
 * Round a value to three decimal places for display.
 *
 * Rounds the scaled binary64 value with `Math.round`, not exact decimal
 * arithmetic. A magnitude too large to scale has no thousandths and returns
 * unchanged.
 */
export function roundToThousandths(value: number): number {
  // A value past a thousandth of the largest double has no thousandths.
  return Math.abs(value) > Number.MAX_VALUE / 1_000
    ? value
    : Math.round(value * 1_000) / 1_000;
}
