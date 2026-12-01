/* ------------------------------------------------------------------------
 * Shares over the spinal joints within their ranges
 * ---------------------------------------------------------------------- */

/*
 * An angle shared over joints by weights, each within the room its range
 * leaves on the angle's side: the joints take the angle in proportion to
 * their weights; where one fills its room, it keeps that and the rest is
 * shared again over the others in their weights. At most one pass per joint,
 * so the result is a closed form of its inputs.
 * Parameter angle: The angle shared, degrees, either sign.
 * Parameter weights: Each joint's weight, not negative.
 * Parameter rooms: Each joint's room on the angle's side, degrees, not
 * negative.
 * Returns: Each joint's share, degrees, with the angle's sign; their sum is
 * the angle while it does not exceed the summed rooms of the weighted joints,
 * and that sum beyond.
 */
export function humanTrunkPoseDistribute(
  angle: number,
  weights: readonly number[],
  rooms: readonly number[],
): number[] {
  const sign: number = Math.sign(angle);
  const shares: number[] = weights.map((): number => 0);
  const open: boolean[] = weights.map((w: number): boolean => w > 0);
  let rest: number = Math.abs(angle);
  for (let pass: number = 0; pass < weights.length && rest > 0; ++pass) {
    let total: number = 0;
    for (let i: number = 0; i < weights.length; ++i)
      if (open[i]) total += weights[i]!;
    if (total === 0) break;
    // Joints whose proportional share overflows their room take the room
    // and leave the pass; the others are shared again with what remains.
    let filled: boolean = false;
    for (let i: number = 0; i < weights.length; ++i)
      if (open[i] && (rest * weights[i]!) / total >= rooms[i]!) {
        shares[i] = rooms[i]!;
        open[i] = false;
        filled = true;
      }
    if (filled) {
      rest =
        Math.abs(angle) -
        shares.reduce((sum: number, share: number): number => sum + share, 0);
      continue;
    }
    for (let i: number = 0; i < weights.length; ++i)
      if (open[i]) shares[i] = (rest * weights[i]!) / total;
    rest = 0;
  }
  return shares.map((share: number): number => sign * share);
}
