/** Ease a surface blend with a clamped quintic share whose first two derivatives vanish at the ends. */
export function readHumanQuinticShare(t: number): number {
  const c: number = Math.min(1, Math.max(0, t));
  return c * c * c * (10 - 15 * c + 6 * c * c);
}
