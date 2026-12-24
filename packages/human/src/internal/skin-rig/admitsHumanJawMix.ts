/**
 * Whether a registered jaw reaches a mixture of its observed motions.
 *
 * The motions of a jaw narrow together: a wide-open jaw can hardly move aside or
 * forward, and a jaw at the end of its side shift hardly opens further. Each
 * observed end is a reached place, so every mixture whose shares of the observed
 * motions sum to at most one lies between reached places.
 *
 * ESTIMATE: the space a jaw reaches is taken as convex. The border movements of
 * the incisors enclose one space that ends in a point at the full opening.
 *
 * @reference Posselt 1952, "Studies in the mobility of the human mandible", Acta
 *   Odontologica Scandinavica 10, supplement 10: the border movements.
 * @param shares Each motion's share of its observed end, 0 to 1.
 * @returns Whether the mixture lies within the observed ends.
 */
export function admitsHumanJawMix(shares: readonly number[]): boolean {
  // Shares that were divided from millimetres sum to one only within rounding.
  return shares.reduce((sum: number, share: number): number => sum + share, 0) <=
    1 + 8 * Number.EPSILON;
}
