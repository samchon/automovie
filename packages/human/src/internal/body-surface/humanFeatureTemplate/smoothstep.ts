/*
 * The quintic smoothstep on [0, 1], clamped: its first two derivatives vanish at both ends.
 */
export function smoothstep(t: number): number {
  const c: number = Math.min(1, Math.max(0, t));
  return c * c * c * (10 - 15 * c + 6 * c * c);
}
