/**
 * Produce a one-word binary64 estimate of a nonoverlapping expansion.
 *
 * Source: `mourner/robust-predicates@4b3c7422fd` (Unlicense / Public Domain),
 * `src/util.js:108-112`.
 */
export function shewchukEstimate(elen: number, e: Float64Array): number {
  let Q: number = e[0]!;
  for (let i: number = 1; i < elen; ++i) Q += e[i]!;
  return Q;
}
