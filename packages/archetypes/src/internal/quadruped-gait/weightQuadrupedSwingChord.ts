/**
 * The body path's share of a swing at its eased share: 1 - (1 - sin(pi s))^2,
 * nil at both ends and one mid-swing, rising fast after liftoff and falling
 * late before touchdown. The hoof's end velocity is nil with the ends alone:
 * there the ground path and the body path meet at the foothold.
 * Parameter amount: The swing's eased share, 0 to 1.
 * Returns: The weight.
 */
export function weightQuadrupedSwingChord(amount: number): number {
  const s: number = Math.sin(Math.PI * Math.min(1, Math.max(0, amount)));
  return s * (2 - s);
}
