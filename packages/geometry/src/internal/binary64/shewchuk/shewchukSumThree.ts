import { shewchukSum } from "./shewchukSum";

/**
 * Sum three nonoverlapping binary64 expansions using caller-provided scratch.
 *
 * Source: `mourner/robust-predicates@4b3c7422fd` (Unlicense / Public Domain),
 * `src/util.js:66-68`.
 */
export function shewchukSumThree(
  alen: number,
  a: Float64Array,
  blen: number,
  b: Float64Array,
  clen: number,
  c: Float64Array,
  tmp: Float64Array,
  out: Float64Array,
): number {
  return shewchukSum(shewchukSum(alen, a, blen, b, tmp), tmp, clen, c, out);
}
