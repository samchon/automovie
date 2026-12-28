import { powerOfTwo } from "./binary64Operations/powerOfTwo";
import { dyadicDeterminantToBinary64 } from "./dyadicDeterminantToBinary64";
import { exactOrient3dBigInt } from "./exactOrient3dBigInt";
import { SHEWCHUK_EPSILON } from "./shewchuk/SHEWCHUK_EPSILON";
import { SHEWCHUK_RESULT_ERR_BOUND } from "./shewchuk/SHEWCHUK_RESULT_ERR_BOUND";
import { shewchukCrossProduct } from "./shewchuk/shewchukCrossProduct";
import { shewchukEstimate } from "./shewchuk/shewchukEstimate";
import { shewchukScale } from "./shewchuk/shewchukScale";
import { shewchukSum } from "./shewchuk/shewchukSum";
import { shewchukTwoOneProduct } from "./shewchuk/shewchukTwoOneProduct";
import { shewchukTwoProduct } from "./shewchuk/shewchukTwoProduct";
import { rescaleDeterminant } from "./rescaleDeterminant";
import { scaleByPowerOfTwo } from "./scaleByPowerOfTwo";
import { uniformPredicateShift } from "./uniformPredicateShift";

const O3D_ERR_BOUND_A: number = (7 + 56 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
const O3D_ERR_BOUND_B: number = (3 + 28 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
const O3D_ERR_BOUND_C: number =
  (26 + 288 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON * SHEWCHUK_EPSILON;
// Nonzero inputs and differences in [2^-250, 2^300] guarantee every Stage A-D
// product, TwoProduct error tail, and error bound stays normal and finite.
const O3D_SAFE_MIN: number = powerOfTwo(-250);
const O3D_SAFE_MAX: number = powerOfTwo(300);
const O3D_FAST_PERM_MIN: number = powerOfTwo(-600);
const O3D_FAST_PERM_MAX: number = powerOfTwo(900);
const O3D_UNDERFLOW_SLACK: number = powerOfTwo(-768);

/**
 * Exact adaptive-precision 3D orientation predicate (Shewchuk 1997).
 *
 * Returns `det([a - d, b - d, c - d])`: positive when `d` lies below the
 * right-hand plane of `(a, b, c)`, negative when `d` lies above it (positive
 * right-hand tetrahedron volume `dot((b - a) x (c - a), d - a) = -orient3d`),
 * and `0` when coplanar. The Stage-A fast filter uses stack-local scalars only
 * with zero heap allocations and zero module-level mutable scratch arrays.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * adaptive orient3d test
 */
export function orient3d(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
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
    permanent > O3D_FAST_PERM_MIN &&
    permanent < O3D_FAST_PERM_MAX &&
    adzplus + bdzplus + cdzplus < O3D_SAFE_MAX
  ) {
    const errbound: number =
      O3D_ERR_BOUND_A * permanent + O3D_UNDERFLOW_SLACK;
    if (det > errbound || -det > errbound) return det;
  }

  if (
    unsafeOrient3dScalar(ax) || unsafeOrient3dScalar(ay) || unsafeOrient3dScalar(az) ||
    unsafeOrient3dScalar(bx) || unsafeOrient3dScalar(by) || unsafeOrient3dScalar(bz) ||
    unsafeOrient3dScalar(cx) || unsafeOrient3dScalar(cy) || unsafeOrient3dScalar(cz) ||
    unsafeOrient3dScalar(dx) || unsafeOrient3dScalar(dy) || unsafeOrient3dScalar(dz) ||
    unsafeOrient3dScalar(adx) || unsafeOrient3dScalar(bdx) || unsafeOrient3dScalar(cdx) ||
    unsafeOrient3dScalar(ady) || unsafeOrient3dScalar(bdy) || unsafeOrient3dScalar(cdy) ||
    unsafeOrient3dScalar(adz) || unsafeOrient3dScalar(bdz) || unsafeOrient3dScalar(cdz)
  ) {
    return orient3dExtreme(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
  }

  // No product underflows here, so each exact term is zero, as in a plane along two axes.
  if (permanent === 0) return 0;

  const errbound: number = O3D_ERR_BOUND_A * permanent;
  if (det > errbound || -det > errbound) return det;

  return orient3dAdapt(
    ax,
    ay,
    az,
    bx,
    by,
    bz,
    cx,
    cy,
    cz,
    dx,
    dy,
    dz,
    permanent,
  );
}

function orient3dExtreme(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
): number {
  let minNonZero: number = Infinity;
  let maxAbs: number = 0;
  for (const v of [ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz]) {
    const mag: number = v < 0 ? -v : v;
    if (mag > 0) {
      if (mag < minNonZero) minNonZero = mag;
      if (mag > maxAbs) maxAbs = mag;
    }
  }
  const shift: number | null = uniformPredicateShift(minNonZero, maxAbs, 190);
  if (shift !== null) {
    const sax: number = scaleByPowerOfTwo(ax, shift);
    const say: number = scaleByPowerOfTwo(ay, shift);
    const saz: number = scaleByPowerOfTwo(az, shift);
    const sbx: number = scaleByPowerOfTwo(bx, shift);
    const sby: number = scaleByPowerOfTwo(by, shift);
    const sbz: number = scaleByPowerOfTwo(bz, shift);
    const scx: number = scaleByPowerOfTwo(cx, shift);
    const scy: number = scaleByPowerOfTwo(cy, shift);
    const scz: number = scaleByPowerOfTwo(cz, shift);
    const sdx: number = scaleByPowerOfTwo(dx, shift);
    const sdy: number = scaleByPowerOfTwo(dy, shift);
    const sdz: number = scaleByPowerOfTwo(dz, shift);
    const adx: number = sax - sdx;
    const bdx: number = sbx - sdx;
    const cdx: number = scx - sdx;
    const ady: number = say - sdy;
    const bdy: number = sby - sdy;
    const cdy: number = scy - sdy;
    const adz: number = saz - sdz;
    const bdz: number = sbz - sdz;
    const cdz: number = scz - sdz;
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
    const permanent: number =
      (Math.abs(bdxcdy) + Math.abs(cdxbdy)) * Math.abs(adz) +
      (Math.abs(cdxady) + Math.abs(adxcdy)) * Math.abs(bdz) +
      (Math.abs(adxbdy) + Math.abs(bdxady)) * Math.abs(cdz);
    const errbound: number = O3D_ERR_BOUND_A * permanent;
    const scaledDet: number =
      permanent === 0
        ? 0
        : det > errbound || -det > errbound
          ? det
          : orient3dAdapt(sax, say, saz, sbx, sby, sbz, scx, scy, scz, sdx, sdy, sdz, permanent);
    return rescaleDeterminant(scaledDet, -3 * shift);
  }
  const exact = exactOrient3dBigInt(
    ax,
    ay,
    az,
    bx,
    by,
    bz,
    cx,
    cy,
    cz,
    dx,
    dy,
    dz,
  );
  return dyadicDeterminantToBinary64(exact.det, exact.exponent);
}

function unsafeOrient3dScalar(value: number): boolean {
  if (value === 0) return false;
  const mag: number = value < 0 ? -value : value;
  return mag < O3D_SAFE_MIN || mag > O3D_SAFE_MAX;
}

function tailInit(
  xtail: number,
  ytail: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  a: Float64Array,
  b: Float64Array,
): number {
  if (xtail === 0) {
    if (ytail === 0) {
      a[0] = 0;
      b[0] = 0;
      return 1;
    }
    shewchukTwoProduct(-ytail, ax, a);
    shewchukTwoProduct(ytail, bx, b);
    return 2;
  }
  if (ytail === 0) {
    shewchukTwoProduct(xtail, ay, a);
    shewchukTwoProduct(-xtail, by, b);
    return 2;
  }
  shewchukCrossProduct(xtail, ax, ytail, ay, a);
  shewchukCrossProduct(ytail, by, xtail, bx, b);
  return 4;
}

function orient3dAdapt(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
  permanent: number,
): number {
  const bc: Float64Array = new Float64Array(4);
  const ca: Float64Array = new Float64Array(4);
  const ab: Float64Array = new Float64Array(4);
  const s8: Float64Array = new Float64Array(8);
  const s8b: Float64Array = new Float64Array(8);
  const s16: Float64Array = new Float64Array(16);
  let fin: Float64Array = new Float64Array(192);
  let fin2: Float64Array = new Float64Array(192);

  function finAdd(finLen: number, alen: number, a: Float64Array): number {
    const nextLen: number = shewchukSum(finLen, fin, alen, a, fin2);
    const tmp: Float64Array = fin;
    fin = fin2;
    fin2 = tmp;
    return nextLen;
  }

  const adx: number = ax - dx;
  const bdx: number = bx - dx;
  const cdx: number = cx - dx;
  const ady: number = ay - dy;
  const bdy: number = by - dy;
  const cdy: number = cy - dy;
  const adz: number = az - dz;
  const bdz: number = bz - dz;
  const cdz: number = cz - dz;

  shewchukCrossProduct(bdx, bdy, cdx, cdy, bc);
  shewchukCrossProduct(cdx, cdy, adx, ady, ca);
  shewchukCrossProduct(adx, ady, bdx, bdy, ab);

  let finLen: number = shewchukSum(
    shewchukSum(
      shewchukScale(4, bc, adz, s8),
      s8,
      shewchukScale(4, ca, bdz, s8b),
      s8b,
      s16,
    ),
    s16,
    shewchukScale(4, ab, cdz, s8),
    s8,
    fin,
  );

  let det: number = shewchukEstimate(finLen, fin);
  let errbound: number = O3D_ERR_BOUND_B * permanent;
  if (det >= errbound || -det >= errbound) return det;

  let bvirt: number = ax - adx;
  const adxtail: number = ax - (adx + bvirt) + (bvirt - dx);
  bvirt = bx - bdx;
  const bdxtail: number = bx - (bdx + bvirt) + (bvirt - dx);
  bvirt = cx - cdx;
  const cdxtail: number = cx - (cdx + bvirt) + (bvirt - dx);
  bvirt = ay - ady;
  const adytail: number = ay - (ady + bvirt) + (bvirt - dy);
  bvirt = by - bdy;
  const bdytail: number = by - (bdy + bvirt) + (bvirt - dy);
  bvirt = cy - cdy;
  const cdytail: number = cy - (cdy + bvirt) + (bvirt - dy);
  bvirt = az - adz;
  const adztail: number = az - (adz + bvirt) + (bvirt - dz);
  bvirt = bz - bdz;
  const bdztail: number = bz - (bdz + bvirt) + (bvirt - dz);
  bvirt = cz - cdz;
  const cdztail: number = cz - (cdz + bvirt) + (bvirt - dz);

  if (
    adxtail === 0 &&
    bdxtail === 0 &&
    cdxtail === 0 &&
    adytail === 0 &&
    bdytail === 0 &&
    cdytail === 0 &&
    adztail === 0 &&
    bdztail === 0 &&
    cdztail === 0
  )
    return det;

  errbound =
    O3D_ERR_BOUND_C * permanent + SHEWCHUK_RESULT_ERR_BOUND * Math.abs(det);
  det +=
    adz * (bdx * cdytail + cdy * bdxtail - (bdy * cdxtail + cdx * bdytail)) +
    adztail * (bdx * cdy - bdy * cdx) +
    bdz * (cdx * adytail + ady * cdxtail - (cdy * adxtail + adx * cdytail)) +
    bdztail * (cdx * ady - cdy * adx) +
    cdz * (adx * bdytail + bdy * adxtail - (ady * bdxtail + bdx * adytail)) +
    cdztail * (adx * bdy - ady * bdx);
  if (det >= errbound || -det >= errbound) return det;

  const atB: Float64Array = new Float64Array(4);
  const atC: Float64Array = new Float64Array(4);
  const btC: Float64Array = new Float64Array(4);
  const btA: Float64Array = new Float64Array(4);
  const ctA: Float64Array = new Float64Array(4);
  const ctB: Float64Array = new Float64Array(4);
  const bct: Float64Array = new Float64Array(8);
  const cat: Float64Array = new Float64Array(8);
  const abt: Float64Array = new Float64Array(8);
  const s12: Float64Array = new Float64Array(12);
  const u: Float64Array = new Float64Array(4);
  const pair: Float64Array = new Float64Array(2);

  function tailAdd(
    currentLen: number,
    a: number,
    b: number,
    k: number,
    z: number,
  ): number {
    shewchukTwoProduct(a, b, pair);
    shewchukTwoOneProduct(pair[1]!, pair[0]!, k, u);
    let len: number = finAdd(currentLen, 4, u);
    if (z !== 0) {
      shewchukTwoOneProduct(pair[1]!, pair[0]!, z, u);
      len = finAdd(len, 4, u);
    }
    return len;
  }

  const atLen: number = tailInit(
    adxtail,
    adytail,
    bdx,
    bdy,
    cdx,
    cdy,
    atB,
    atC,
  );
  const btLen: number = tailInit(
    bdxtail,
    bdytail,
    cdx,
    cdy,
    adx,
    ady,
    btC,
    btA,
  );
  const ctLen: number = tailInit(
    cdxtail,
    cdytail,
    adx,
    ady,
    bdx,
    bdy,
    ctA,
    ctB,
  );

  const bctLen: number = shewchukSum(btLen, btC, ctLen, ctB, bct);
  finLen = finAdd(finLen, shewchukScale(bctLen, bct, adz, s16), s16);

  const catLen: number = shewchukSum(ctLen, ctA, atLen, atC, cat);
  finLen = finAdd(finLen, shewchukScale(catLen, cat, bdz, s16), s16);

  const abtLen: number = shewchukSum(atLen, atB, btLen, btA, abt);
  finLen = finAdd(finLen, shewchukScale(abtLen, abt, cdz, s16), s16);

  if (adztail !== 0) {
    finLen = finAdd(finLen, shewchukScale(4, bc, adztail, s12), s12);
    finLen = finAdd(finLen, shewchukScale(bctLen, bct, adztail, s16), s16);
  }
  if (bdztail !== 0) {
    finLen = finAdd(finLen, shewchukScale(4, ca, bdztail, s12), s12);
    finLen = finAdd(finLen, shewchukScale(catLen, cat, bdztail, s16), s16);
  }
  if (cdztail !== 0) {
    finLen = finAdd(finLen, shewchukScale(4, ab, cdztail, s12), s12);
    finLen = finAdd(finLen, shewchukScale(abtLen, abt, cdztail, s16), s16);
  }

  if (adxtail !== 0) {
    if (bdytail !== 0) finLen = tailAdd(finLen, adxtail, bdytail, cdz, cdztail);
    if (cdytail !== 0)
      finLen = tailAdd(finLen, -adxtail, cdytail, bdz, bdztail);
  }
  if (bdxtail !== 0) {
    if (cdytail !== 0) finLen = tailAdd(finLen, bdxtail, cdytail, adz, adztail);
    if (adytail !== 0)
      finLen = tailAdd(finLen, -bdxtail, adytail, cdz, cdztail);
  }
  if (cdxtail !== 0) {
    if (adytail !== 0) finLen = tailAdd(finLen, cdxtail, adytail, bdz, bdztail);
    if (bdytail !== 0)
      finLen = tailAdd(finLen, -cdxtail, bdytail, adz, adztail);
  }

  return fin[finLen - 1]!;
}
