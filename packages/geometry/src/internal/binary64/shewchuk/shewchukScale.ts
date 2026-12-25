import { SHEWCHUK_SPLITTER } from "./SHEWCHUK_SPLITTER";

/**
 * Multiply a nonoverlapping binary64 expansion by a scalar eliminating zeros
 * (Shewchuk `scale_expansion_zeroelim`).
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * operation, `src/util.js:71-101` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function shewchukScale(
  elen: number,
  e: Float64Array,
  b: number,
  h: Float64Array,
): number {
  let Q: number;
  let sum: number;
  let hh: number;
  let product1: number;
  let product0: number;
  let bvirt: number;
  let c: number = SHEWCHUK_SPLITTER * b;
  const bhi: number = c - (c - b);
  const blo: number = b - bhi;

  let enow: number = e[0]!;
  Q = enow * b;
  c = SHEWCHUK_SPLITTER * enow;
  let ahi: number = c - (c - enow);
  let alo: number = enow - ahi;
  hh = alo * blo - (Q - ahi * bhi - alo * bhi - ahi * blo);
  let hindex: number = 0;
  if (hh !== 0) h[hindex++] = hh;

  for (let i: number = 1; i < elen; ++i) {
    enow = e[i]!;
    product1 = enow * b;
    c = SHEWCHUK_SPLITTER * enow;
    ahi = c - (c - enow);
    alo = enow - ahi;
    product0 = alo * blo - (product1 - ahi * bhi - alo * bhi - ahi * blo);

    sum = Q + product0;
    bvirt = sum - Q;
    hh = Q - (sum - bvirt) + (product0 - bvirt);
    if (hh !== 0) h[hindex++] = hh;

    Q = product1 + sum;
    hh = sum - (Q - product1);
    if (hh !== 0) h[hindex++] = hh;
  }
  if (Q !== 0 || hindex === 0) h[hindex++] = Q;
  return hindex;
}
