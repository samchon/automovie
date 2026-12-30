import { wrapDegrees } from "./wrapDegrees";

/**
 * Wrap an angle in degrees to (-180, 180].
 *
 * A half turn keeps the positive sense. Use {@link wrapDegrees} for [-180,
 * 180).
 */
export function shortestDegrees(degrees: number): number {
  const turn = wrapDegrees(degrees);
  return turn === -180 ? 180 : turn;
}
