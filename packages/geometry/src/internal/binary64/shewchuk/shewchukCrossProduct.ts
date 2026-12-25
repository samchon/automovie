import { SHEWCHUK_SPLITTER } from "./SHEWCHUK_SPLITTER";

/**
 * Write the 4-component exact expansion of `a * d - c * b` into `out[0..3]`
 * and return `out[3]`.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * operation, `compile.js:69-72` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function shewchukCrossProduct(
  a: number,
  b: number,
  c: number,
  d: number,
  out: Float64Array,
): number {
  const s1: number = a * d;
  let split: number = SHEWCHUK_SPLITTER * a;
  let ahi: number = split - (split - a);
  let alo: number = a - ahi;
  split = SHEWCHUK_SPLITTER * d;
  let bhi: number = split - (split - d);
  let blo: number = d - bhi;
  const s0: number = alo * blo - (s1 - ahi * bhi - alo * bhi - ahi * blo);

  const t1: number = c * b;
  split = SHEWCHUK_SPLITTER * c;
  ahi = split - (split - c);
  alo = c - ahi;
  split = SHEWCHUK_SPLITTER * b;
  bhi = split - (split - b);
  blo = b - bhi;
  const t0: number = alo * blo - (t1 - ahi * bhi - alo * bhi - ahi * blo);

  let _i: number = s0 - t0;
  let bvirt: number = s0 - _i;
  out[0] = s0 - (_i + bvirt) + (bvirt - t0);
  const _j: number = s1 + _i;
  bvirt = _j - s1;
  const _0: number = s1 - (_j - bvirt) + (_i - bvirt);

  _i = _0 - t1;
  bvirt = _0 - _i;
  out[1] = _0 - (_i + bvirt) + (bvirt - t1);
  const u3: number = _j + _i;
  bvirt = u3 - _j;
  out[2] = _j - (u3 - bvirt) + (_i - bvirt);
  out[3] = u3;
  return u3;
}
