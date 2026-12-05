/*
 * Shared vector arithmetic preserves the original jointed path's order.
 */
/**
 * Quintic smoothstep, constant outside its closed unit span.
 */
export function smoothstep(x: number): number {
  const c: number = Math.min(1, Math.max(0, x));
  return c * c * c * (10 + c * (-15 + 6 * c));
}
