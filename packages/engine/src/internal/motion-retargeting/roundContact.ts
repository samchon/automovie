/**
 * Six-decimal rounding so a warning message stays readable and stable.
 */
export function roundContact(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
