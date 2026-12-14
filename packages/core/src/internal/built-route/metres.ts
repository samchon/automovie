/**
 * Metres for a message, rounded to the millimetre.
 */
export function metres(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}
