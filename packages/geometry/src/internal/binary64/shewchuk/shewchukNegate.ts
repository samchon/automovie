/**
 * Negate all entries of a binary64 expansion in place.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * operation, `src/util.js:103-106` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function shewchukNegate(elen: number, e: Float64Array): number {
  for (let i: number = 0; i < elen; ++i) e[i] = -e[i]!;
  return elen;
}
