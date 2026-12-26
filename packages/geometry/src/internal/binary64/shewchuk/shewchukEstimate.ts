/**
 * Produce a one-word binary64 estimate of a nonoverlapping expansion.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * expansion sum estimate
 */
export function shewchukEstimate(elen: number, e: Float64Array): number {
  let Q: number = e[0]!;
  for (let i: number = 1; i < elen; ++i) Q += e[i]!;
  return Q;
}
