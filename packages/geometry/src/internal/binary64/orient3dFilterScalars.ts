import { powerOfTwo } from "./binary64Operations/powerOfTwo";
import { SHEWCHUK_EPSILON } from "./shewchuk/SHEWCHUK_EPSILON";

const ERROR_BOUND: number = (7 + 56 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
// Nonzero inputs and differences in [2^-250, 2^300] keep every product,
// permanent, and error bound strictly normal and finite in binary64.
const SAFE_MIN: number = powerOfTwo(-250);
const SAFE_MAX: number = powerOfTwo(300);
const FAST_PERM_MIN: number = powerOfTwo(-600);
const FAST_PERM_MAX: number = powerOfTwo(900);
const UNDERFLOW_SLACK: number = powerOfTwo(-768);

/**
 * The first stage of `orient3d` alone: its determinant when plain arithmetic
 * already settles the sign, and zero when it does not.
 *
 * A bounded permanent and an underflow allowance can settle the sign
 * before checking each coordinate. Otherwise only ordinary exponents
 * admit the unpadded error bound. Zero asks for an exact determinant.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * first stage of the orient3d test
 */
export function orient3dFilterScalars(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
  dx: number, dy: number, dz: number,
): number {
  const adx: number = ax - dx;
  const bdx: number = bx - dx;
  const cdx: number = cx - dx;
  const ady: number = ay - dy;
  const bdy: number = by - dy;
  const cdy: number = cy - dy;
  const adz: number = az - dz;
  const bdz: number = bz - dz;
  const cdz: number = cz - dz;
  const bdxcdy: number = bdx * cdy;
  const cdxbdy: number = cdx * bdy;
  const cdxady: number = cdx * ady;
  const adxcdy: number = adx * cdy;
  const adxbdy: number = adx * bdy;
  const bdxady: number = bdx * ady;
  const det: number =
    adz * (bdxcdy - cdxbdy) +
    bdz * (cdxady - adxcdy) +
    cdz * (adxbdy - bdxady);
  const adzplus: number = Math.abs(adz);
  const bdzplus: number = Math.abs(bdz);
  const cdzplus: number = Math.abs(cdz);
  const permanent: number =
    (Math.abs(bdxcdy) + Math.abs(cdxbdy)) * adzplus +
    (Math.abs(cdxady) + Math.abs(adxcdy)) * bdzplus +
    (Math.abs(adxbdy) + Math.abs(bdxady)) * cdzplus;
  if (
    permanent > FAST_PERM_MIN &&
    permanent < FAST_PERM_MAX &&
    adzplus + bdzplus + cdzplus < SAFE_MAX
  ) {
    const fastBound: number = ERROR_BOUND * permanent + UNDERFLOW_SLACK;
    if (det > fastBound || -det > fastBound) return det;
  }
  if (
    unsafeScalar(ax) || unsafeScalar(ay) || unsafeScalar(az) ||
    unsafeScalar(bx) || unsafeScalar(by) || unsafeScalar(bz) ||
    unsafeScalar(cx) || unsafeScalar(cy) || unsafeScalar(cz) ||
    unsafeScalar(dx) || unsafeScalar(dy) || unsafeScalar(dz) ||
    unsafeScalar(adx) || unsafeScalar(bdx) || unsafeScalar(cdx) ||
    unsafeScalar(ady) || unsafeScalar(bdy) || unsafeScalar(cdy) ||
    unsafeScalar(adz) || unsafeScalar(bdz) || unsafeScalar(cdz)
  )
    return 0;
  const bound: number = ERROR_BOUND * permanent;
  return det > bound || -det > bound ? det : 0;
}

function unsafeScalar(value: number): boolean {
  if (value === 0) return false;
  const mag: number = value < 0 ? -value : value;
  return mag < SAFE_MIN || mag > SAFE_MAX;
}
