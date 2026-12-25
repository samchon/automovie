import { SHEWCHUK_EPSILON } from "./shewchuk/SHEWCHUK_EPSILON";
import { SHEWCHUK_RESULT_ERR_BOUND } from "./shewchuk/SHEWCHUK_RESULT_ERR_BOUND";
import { shewchukCrossProduct } from "./shewchuk/shewchukCrossProduct";
import { shewchukEstimate } from "./shewchuk/shewchukEstimate";
import { shewchukSum } from "./shewchuk/shewchukSum";

const CCW_ERR_BOUND_A: number = (3 + 16 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
const CCW_ERR_BOUND_B: number = (2 + 12 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
const CCW_ERR_BOUND_C: number =
  (9 + 64 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON * SHEWCHUK_EPSILON;

/**
 * Exact adaptive-precision 2D orientation predicate (Shewchuk 1997).
 *
 * Returns a positive value if `(a, b, c)` is counterclockwise in right-handed
 * Cartesian coordinates (`det([a - c, b - c]) > 0`), negative if clockwise,
 * and `0` if collinear. The Stage-A fast filter uses stack-local scalars only
 * with zero heap allocations and zero module-level mutable scratch arrays.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * adaptive test, `src/orient2d.js:1-63` at 4b3c7422fd (Unlicense / Public Domain)
 */
export function orient2d(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): number {
  const detleft: number = (ax - cx) * (by - cy);
  const detright: number = (ay - cy) * (bx - cx);
  const det: number = detleft - detright;

  const detsum: number = Math.abs(detleft + detright);
  if (Math.abs(det) >= CCW_ERR_BOUND_A * detsum) return det;

  return orient2dAdapt(ax, ay, bx, by, cx, cy, detsum);
}

function orient2dAdapt(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  detsum: number,
): number {
  const B: Float64Array = new Float64Array(4);
  const acx: number = ax - cx;
  const bcx: number = bx - cx;
  const acy: number = ay - cy;
  const bcy: number = by - cy;

  shewchukCrossProduct(acx, bcx, acy, bcy, B);

  let det: number = shewchukEstimate(4, B);
  let errbound: number = CCW_ERR_BOUND_B * detsum;
  if (det >= errbound || -det >= errbound) return det;

  let bvirt: number = ax - acx;
  const acxtail: number = ax - (acx + bvirt) + (bvirt - cx);
  bvirt = bx - bcx;
  const bcxtail: number = bx - (bcx + bvirt) + (bvirt - cx);
  bvirt = ay - acy;
  const acytail: number = ay - (acy + bvirt) + (bvirt - cy);
  bvirt = by - bcy;
  const bcytail: number = by - (bcy + bvirt) + (bvirt - cy);

  if (acxtail === 0 && acytail === 0 && bcxtail === 0 && bcytail === 0)
    return det;

  errbound =
    CCW_ERR_BOUND_C * detsum + SHEWCHUK_RESULT_ERR_BOUND * Math.abs(det);
  det += acx * bcytail + bcy * acxtail - (acy * bcxtail + bcx * acytail);
  if (det >= errbound || -det >= errbound) return det;

  const u: Float64Array = new Float64Array(4);
  const C1: Float64Array = new Float64Array(8);
  const C2: Float64Array = new Float64Array(12);
  const D: Float64Array = new Float64Array(16);

  shewchukCrossProduct(acxtail, bcx, acytail, bcy, u);
  const c1Len: number = shewchukSum(4, B, 4, u, C1);

  shewchukCrossProduct(acx, bcxtail, acy, bcytail, u);
  const c2Len: number = shewchukSum(c1Len, C1, 4, u, C2);

  shewchukCrossProduct(acxtail, bcxtail, acytail, bcytail, u);
  const dLen: number = shewchukSum(c2Len, C2, 4, u, D);

  return D[dLen - 1]!;
}
