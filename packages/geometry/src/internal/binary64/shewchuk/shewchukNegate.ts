/**
 * Negate all entries of a binary64 expansion in place.
 *
 * Source: `mourner/robust-predicates@4b3c7422fd` (Unlicense / Public Domain),
 * `src/util.js:103-106`.
 */
export function shewchukNegate(elen: number, e: Float64Array): number {
  for (let i: number = 0; i < elen; ++i) e[i] = -e[i]!;
  return elen;
}
