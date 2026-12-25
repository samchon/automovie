/**
 * Produce a one-word binary64 estimate of a nonoverlapping expansion.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * operation, `src/util.js:108-112` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function shewchukEstimate(elen: number, e: Float64Array): number {
  let Q: number = e[0]!;
  for (let i: number = 1; i < elen; ++i) Q += e[i]!;
  return Q;
}
