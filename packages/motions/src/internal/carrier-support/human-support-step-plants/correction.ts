/**
 * Minimum translation of one finite interval inside its support.
 */
export function correction(
  low: number,
  high: number,
  extent: number,
): number | null {
  if (high - low > extent + 1e-12) return null;
  return Math.max(0, -extent / 2 - low) + Math.min(0, extent / 2 - high);
}
