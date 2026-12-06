/**
 * Degrees wrapped to [-180, 180): a half turn either way reads -180.
 */
export function planHangBracedWrap(degrees: number): number {
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}
