import { positiveModulo } from "./positiveModulo";

/**
 * Wrap an angle in degrees to [-180, 180).
 *
 * The difference of two headings passed through it is the signed shortest arc
 * between them.
 */
export function wrapDegrees(degrees: number): number {
  return positiveModulo(degrees + 180, 360) - 180;
}
