/*
 * Shared vector arithmetic preserves the original jointed path's order.
 */
/** Quintic smoothstep, constant outside `[0, 1]`. */
export function smoothstep(x: number): number {
  const c: number = Math.min(1, Math.max(0, x));
  return c * c * c * (10 + c * (-15 + 6 * c));
}
