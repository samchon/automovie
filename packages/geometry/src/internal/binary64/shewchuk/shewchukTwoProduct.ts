import { SHEWCHUK_SPLITTER } from "./SHEWCHUK_SPLITTER";

/**
 * Write the 2-component exact product `[lo, hi]` of `a * b` into `out[0..1]`.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * operation, `compile.js:31-35` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function shewchukTwoProduct(
  a: number,
  b: number,
  out: Float64Array,
): void {
  const x: number = a * b;
  let split: number = SHEWCHUK_SPLITTER * a;
  const ahi: number = split - (split - a);
  const alo: number = a - ahi;
  split = SHEWCHUK_SPLITTER * b;
  const bhi: number = split - (split - b);
  const blo: number = b - bhi;
  out[0] = alo * blo - (x - ahi * bhi - alo * bhi - ahi * blo);
  out[1] = x;
}
