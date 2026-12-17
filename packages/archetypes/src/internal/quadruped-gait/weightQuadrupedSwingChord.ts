/**
 * Blend the ground chord into the moving body path. Eased distance
 * already starts and ends at rest, so its remaining ground share is
 * (1 - sin(pi s))². Elapsed time advances through both contacts. Its
 * weight sin²(pi s) must supply the zero slope at each contact itself.
 *
 * @param amount Fraction of the swing, from zero to one.
 * @param basis Whether the fraction measures eased distance or elapsed time.
 * @returns The body path's share.
 */
export function weightQuadrupedSwingChord(
  amount: number,
  basis: "eased" | "elapsed",
): number {
  const s: number = Math.sin(Math.PI * Math.min(1, Math.max(0, amount)));
  return basis === "elapsed" ? s * s : s * (2 - s);
}
