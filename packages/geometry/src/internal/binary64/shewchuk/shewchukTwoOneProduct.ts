import { SHEWCHUK_SPLITTER } from "./SHEWCHUK_SPLITTER";

/**
 * Write the 4-component exact expansion of `(a1 + a0) * b` into `out[0..3]`.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * operation, `compile.js:61-67` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function shewchukTwoOneProduct(
  a1: number,
  a0: number,
  b: number,
  out: Float64Array,
): void {
  let split: number = SHEWCHUK_SPLITTER * b;
  const bhi: number = split - (split - b);
  const blo: number = b - bhi;

  const _i: number = a0 * b;
  split = SHEWCHUK_SPLITTER * a0;
  let ahi: number = split - (split - a0);
  let alo: number = a0 - ahi;
  out[0] = alo * blo - (_i - ahi * bhi - alo * bhi - ahi * blo);

  const _j: number = a1 * b;
  split = SHEWCHUK_SPLITTER * a1;
  ahi = split - (split - a1);
  alo = a1 - ahi;
  const _0: number = alo * blo - (_j - ahi * bhi - alo * bhi - ahi * blo);

  const _k: number = _i + _0;
  const bvirt: number = _k - _i;
  out[1] = _i - (_k - bvirt) + (_0 - bvirt);

  const u3: number = _j + _k;
  out[2] = _k - (u3 - _j);
  out[3] = u3;
}
