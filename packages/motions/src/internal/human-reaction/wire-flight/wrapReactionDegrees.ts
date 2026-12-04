/**
 * A heading difference wrapped into [-180, 180) for the reaction laws.
 *
 * The double remainder stays distinct from Engine's wrapDegrees on purpose: it
 * rounds a few ULP differently for values such as 0.1, and collapse,
 * knockdown, thrown and wire flight compare its result against exact 90-degree
 * ties, so sharing Engine's kernel would move a tie to the other side.
 */
export function wrapReactionDegrees(degrees: number): number {
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}
