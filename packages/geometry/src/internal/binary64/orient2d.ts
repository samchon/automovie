import { powerOfTwo } from "./binary64Operations/powerOfTwo";
import { binary64SumProductsSign } from "./binary64SumProductsSign";
import { SHEWCHUK_EPSILON } from "./shewchuk/SHEWCHUK_EPSILON";
import { SHEWCHUK_RESULT_ERR_BOUND } from "./shewchuk/SHEWCHUK_RESULT_ERR_BOUND";
import { shewchukCrossProduct } from "./shewchuk/shewchukCrossProduct";
import { shewchukEstimate } from "./shewchuk/shewchukEstimate";
import { shewchukSum } from "./shewchuk/shewchukSum";

const CCW_ERR_BOUND_A: number = (3 + 16 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
const CCW_ERR_BOUND_B: number = (2 + 12 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
const CCW_ERR_BOUND_C: number =
  (9 + 64 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON * SHEWCHUK_EPSILON;

/** Safe lower threshold for fast-filter products (strictly above subnormal underflow). */
const DET_UNDERFLOW_GUARD: number = powerOfTwo(-960);
/** Exponent range inside which Shewchuk two-products cannot overflow or underflow. */
const SAFE_MAX_COORD: number = powerOfTwo(400);
const SAFE_MIN_COORD: number = powerOfTwo(-400);

/**
 * Exact adaptive-precision 2D orientation predicate (Shewchuk 1997), extended
 * with exact overflow/underflow-safe sign evaluation at extreme binary64
 * exponents (`2^-1074 .. 2^+1023`).
 *
 * Returns a positive value if `(a, b, c)` is counterclockwise in right-handed
 * Cartesian coordinates (`det([a - c, b - c]) > 0`), negative if clockwise,
 * and `0` if collinear. The Stage-A fast filter uses stack-local scalars only
 * with zero heap allocations and zero module-level mutable scratch arrays.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * adaptive orient2d test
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

  const detsum: number = Math.abs(detleft) + Math.abs(detright);
  if (
    det !== 0 &&
    Number.isFinite(det) &&
    Math.abs(det) > DET_UNDERFLOW_GUARD &&
    Math.abs(det) >= CCW_ERR_BOUND_A * detsum
  )
    return det;

  if (
    !Number.isFinite(ax) ||
    !Number.isFinite(ay) ||
    !Number.isFinite(bx) ||
    !Number.isFinite(by) ||
    !Number.isFinite(cx) ||
    !Number.isFinite(cy)
  )
    return det;

  const maxCoord: number = Math.max(
    Math.abs(ax),
    Math.abs(ay),
    Math.abs(bx),
    Math.abs(by),
    Math.abs(cx),
    Math.abs(cy),
  );
  if (maxCoord === 0) return 0;

  if (
    maxCoord > SAFE_MAX_COORD ||
    maxCoord < SAFE_MIN_COORD ||
    (ax !== 0 && Math.abs(ax) < SAFE_MIN_COORD) ||
    (ay !== 0 && Math.abs(ay) < SAFE_MIN_COORD) ||
    (bx !== 0 && Math.abs(bx) < SAFE_MIN_COORD) ||
    (by !== 0 && Math.abs(by) < SAFE_MIN_COORD) ||
    (cx !== 0 && Math.abs(cx) < SAFE_MIN_COORD) ||
    (cy !== 0 && Math.abs(cy) < SAFE_MIN_COORD)
  )
    return exactOrient2dSign(ax, ay, bx, by, cx, cy);

  const adapt: number = orient2dAdapt(ax, ay, bx, by, cx, cy, detsum);
  if (adapt !== 0 && Number.isFinite(adapt) && Math.abs(adapt) > DET_UNDERFLOW_GUARD)
    return adapt;
  return exactOrient2dSign(ax, ay, bx, by, cx, cy);
}

/**
 * Exact sign of `(ax - cx)(by - cy) - (ay - cy)(bx - cx)` across all finite
 * binary64 coordinates via exact dyadic summation of the six non-cancelling terms.
 */
function exactOrient2dSign(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): number {
  return (
    binary64SumProductsSign([
      [ax, by],
      [-ax, cy],
      [-cx, by],
      [-ay, bx],
      [ay, cx],
      [cy, bx],
    ]) ?? 0
  );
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
