import { SHEWCHUK_SPLITTER } from "./SHEWCHUK_SPLITTER";

/**
 * Write the 4-component exact expansion of `a * a + b * b` into `out[0..3]`.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * operation, `compile.js:80-84` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function shewchukSquareSum(
  a: number,
  b: number,
  out: Float64Array,
): void {
  const s1: number = a * a;
  let split: number = SHEWCHUK_SPLITTER * a;
  let ahi: number = split - (split - a);
  let alo: number = a - ahi;
  const s0: number = alo * alo - (s1 - ahi * ahi - (ahi + ahi) * alo);

  const t1: number = b * b;
  split = SHEWCHUK_SPLITTER * b;
  ahi = split - (split - b);
  alo = b - ahi;
  const t0: number = alo * alo - (t1 - ahi * ahi - (ahi + ahi) * alo);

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
