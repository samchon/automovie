/*
 * Format one page millimetre value to three fixed decimals.
 *
 * Rounding first keeps a value a whisker below zero from printing a sign: it
 * rounds to negative zero, which `toFixed` writes as `0.000`.
 */
export function svgNumber(value: number): string {
  return (Math.round(value * 1000) / 1000).toFixed(3);
}
