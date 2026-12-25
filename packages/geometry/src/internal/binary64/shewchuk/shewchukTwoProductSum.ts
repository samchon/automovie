import { SHEWCHUK_SPLITTER } from "./SHEWCHUK_SPLITTER";

/**
 * Write the 4-component exact expansion of `a * b + c * d` into `out[0..3]`.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * operation, `compile.js:74-78` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function shewchukTwoProductSum(
  a: number,
  b: number,
  c: number,
  d: number,
  out: Float64Array,
): void {
  const s1: number = a * b;
  let split: number = SHEWCHUK_SPLITTER * a;
  let ahi: number = split - (split - a);
  let alo: number = a - ahi;
  split = SHEWCHUK_SPLITTER * b;
  let bhi: number = split - (split - b);
  let blo: number = b - bhi;
  const s0: number = alo * blo - (s1 - ahi * bhi - alo * bhi - ahi * blo);

  const t1: number = c * d;
  split = SHEWCHUK_SPLITTER * c;
  ahi = split - (split - c);
  alo = c - ahi;
  split = SHEWCHUK_SPLITTER * d;
  bhi = split - (split - d);
  blo = d - bhi;
  const t0: number = alo * blo - (t1 - ahi * bhi - alo * bhi - ahi * blo);

  let _i: number = s0 + t0;
  let bvirt: number = _i - s0;
  out[0] = s0 - (_i - bvirt) + (t0 - bvirt);
  const _j: number = s1 + _i;
  bvirt = _j - s1;
  const _0: number = s1 - (_j - bvirt) + (_i - bvirt);

  _i = _0 + t1;
  bvirt = _i - _0;
  out[1] = _0 - (_i - bvirt) + (t1 - bvirt);
  const u3: number = _j + _i;
  bvirt = u3 - _j;
  out[2] = _j - (u3 - bvirt) + (_i - bvirt);
  out[3] = u3;
}
