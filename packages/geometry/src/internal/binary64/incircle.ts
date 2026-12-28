import { powerOfTwo } from "./binary64Operations/powerOfTwo";
import { dyadicDeterminantToBinary64 } from "./dyadicDeterminantToBinary64";
import { exactIncircleBigInt } from "./exactIncircleBigInt";
import { SHEWCHUK_EPSILON } from "./shewchuk/SHEWCHUK_EPSILON";
import { SHEWCHUK_RESULT_ERR_BOUND } from "./shewchuk/SHEWCHUK_RESULT_ERR_BOUND";
import { shewchukCrossProduct } from "./shewchuk/shewchukCrossProduct";
import { shewchukEstimate } from "./shewchuk/shewchukEstimate";
import { shewchukScale } from "./shewchuk/shewchukScale";
import { shewchukSquareSum } from "./shewchuk/shewchukSquareSum";
import { shewchukSum } from "./shewchuk/shewchukSum";
import { shewchukSumThree } from "./shewchuk/shewchukSumThree";
import { shewchukTwoProductSum } from "./shewchuk/shewchukTwoProductSum";
import { rescaleDeterminant } from "./rescaleDeterminant";
import { scaleByPowerOfTwo } from "./scaleByPowerOfTwo";
import { uniformPredicateShift } from "./uniformPredicateShift";

const ICC_ERR_BOUND_A: number = (10 + 96 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
const ICC_ERR_BOUND_B: number = (4 + 48 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
const ICC_ERR_BOUND_C: number =
  (44 + 576 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON * SHEWCHUK_EPSILON;
// Degree-4 lifted determinant: nonzero inputs and differences in [2^-200, 2^230]
// keep every Stage A-D product, TwoProduct error tail, and bound normal and finite.
const ICC_SAFE_MIN: number = powerOfTwo(-200);
const ICC_SAFE_MAX: number = powerOfTwo(230);
const ICC_FAST_PERM_MIN: number = powerOfTwo(-500);
const ICC_FAST_PERM_MAX: number = powerOfTwo(900);
const ICC_FAST_LIFT_MAX: number = powerOfTwo(460);
const ICC_UNDERFLOW_SLACK: number = powerOfTwo(-600);

/**
 * Exact adaptive-precision 2D incircle predicate (Shewchuk 1997), extended with
 * exact power-of-two rescaling and dyadic BigInt fallback across all finite
 * binary64 exponents.
 *
 * When `(a, b, c)` is counterclockwise (`orient2d(a, b, c) > 0`), returns a
 * positive value if `d` lies strictly inside the circumcircle of `(a, b, c)`,
 * negative if outside, and `0` if cocircular. The Stage-A fast filter uses
 * stack-local scalars only with zero heap allocations and zero module-level
 * mutable scratch arrays.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * adaptive incircle test
 */
export function incircle(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): number {
  const adx: number = ax - dx;
  const bdx: number = bx - dx;
  const cdx: number = cx - dx;
  const ady: number = ay - dy;
  const bdy: number = by - dy;
  const cdy: number = cy - dy;

  const bdxcdy: number = bdx * cdy;
  const cdxbdy: number = cdx * bdy;
  const alift: number = adx * adx + ady * ady;

  const cdxady: number = cdx * ady;
  const adxcdy: number = adx * cdy;
  const blift: number = bdx * bdx + bdy * bdy;

  const adxbdy: number = adx * bdy;
  const bdxady: number = bdx * ady;
  const clift: number = cdx * cdx + cdy * cdy;

  const det: number =
    alift * (bdxcdy - cdxbdy) +
    blift * (cdxady - adxcdy) +
    clift * (adxbdy - bdxady);

  const permanent: number =
    (Math.abs(bdxcdy) + Math.abs(cdxbdy)) * alift +
    (Math.abs(cdxady) + Math.abs(adxcdy)) * blift +
    (Math.abs(adxbdy) + Math.abs(bdxady)) * clift;

  if (
    permanent > ICC_FAST_PERM_MIN &&
    permanent < ICC_FAST_PERM_MAX &&
    alift + blift + clift < ICC_FAST_LIFT_MAX
  ) {
    const errbound: number =
      ICC_ERR_BOUND_A * permanent + ICC_UNDERFLOW_SLACK;
    if (det > errbound || -det > errbound) return det;
  }

  // Exact structural zero: independent of exponent scale for all finite coordinates.
  if (
    (adx === 0 && bdx === 0 && cdx === 0) ||
    (ady === 0 && bdy === 0 && cdy === 0) ||
    (adx === 0 && ady === 0) ||
    (bdx === 0 && bdy === 0) ||
    (cdx === 0 && cdy === 0)
  )
    return 0;

  if (
    unsafeIncircleScalar(ax) || unsafeIncircleScalar(ay) ||
    unsafeIncircleScalar(bx) || unsafeIncircleScalar(by) ||
    unsafeIncircleScalar(cx) || unsafeIncircleScalar(cy) ||
    unsafeIncircleScalar(dx) || unsafeIncircleScalar(dy) ||
    unsafeIncircleScalar(adx) || unsafeIncircleScalar(bdx) || unsafeIncircleScalar(cdx) ||
    unsafeIncircleScalar(ady) || unsafeIncircleScalar(bdy) || unsafeIncircleScalar(cdy)
  ) {
    return incircleExtreme(ax, ay, bx, by, cx, cy, dx, dy);
  }

  const errbound: number = ICC_ERR_BOUND_A * permanent;
  if (det > errbound || -det > errbound) return det;
  if (permanent === 0) return 0;

  return incircleAdapt(ax, ay, bx, by, cx, cy, dx, dy, permanent);
}

function unsafeIncircleScalar(value: number): boolean {
  if (value === 0) return false;
  const mag: number = value < 0 ? -value : value;
  return mag < ICC_SAFE_MIN || mag > ICC_SAFE_MAX;
}

function incircleExtreme(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): number {
  let minNonZero: number = Infinity;
  let maxAbs: number = 0;
  for (const v of [ax, ay, bx, by, cx, cy, dx, dy]) {
    const mag: number = v < 0 ? -v : v;
    if (mag > 0) {
      if (mag < minNonZero) minNonZero = mag;
      if (mag > maxAbs) maxAbs = mag;
    }
  }
  const shift: number | null = uniformPredicateShift(minNonZero, maxAbs, 140);
  if (shift !== null) {
    const sax: number = scaleByPowerOfTwo(ax, shift);
    const say: number = scaleByPowerOfTwo(ay, shift);
    const sbx: number = scaleByPowerOfTwo(bx, shift);
    const sby: number = scaleByPowerOfTwo(by, shift);
    const scx: number = scaleByPowerOfTwo(cx, shift);
    const scy: number = scaleByPowerOfTwo(cy, shift);
    const sdx: number = scaleByPowerOfTwo(dx, shift);
    const sdy: number = scaleByPowerOfTwo(dy, shift);
    const adx: number = sax - sdx;
    const bdx: number = sbx - sdx;
    const cdx: number = scx - sdx;
    const ady: number = say - sdy;
    const bdy: number = sby - sdy;
    const cdy: number = scy - sdy;
    const bdxcdy: number = bdx * cdy;
    const cdxbdy: number = cdx * bdy;
    const alift: number = adx * adx + ady * ady;
    const cdxady: number = cdx * ady;
    const adxcdy: number = adx * cdy;
    const blift: number = bdx * bdx + bdy * bdy;
    const adxbdy: number = adx * bdy;
    const bdxady: number = bdx * ady;
    const clift: number = cdx * cdx + cdy * cdy;
    const det: number =
      alift * (bdxcdy - cdxbdy) +
      blift * (cdxady - adxcdy) +
      clift * (adxbdy - bdxady);
    const permanent: number =
      (Math.abs(bdxcdy) + Math.abs(cdxbdy)) * alift +
      (Math.abs(cdxady) + Math.abs(adxcdy)) * blift +
      (Math.abs(adxbdy) + Math.abs(bdxady)) * clift;
    const errbound: number = ICC_ERR_BOUND_A * permanent;
    const scaledDet: number =
      det > errbound || -det > errbound
        ? det
        : permanent === 0
          ? 0
          : incircleAdapt(sax, say, sbx, sby, scx, scy, sdx, sdy, permanent);
    return rescaleDeterminant(scaledDet, -4 * shift);
  }
  const exact = exactIncircleBigInt(ax, ay, bx, by, cx, cy, dx, dy);
  return dyadicDeterminantToBinary64(exact.det, exact.exponent);
}

function incircleAdapt(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  permanent: number,
): number {
  const bc: Float64Array = new Float64Array(4);
  const ca: Float64Array = new Float64Array(4);
  const ab: Float64Array = new Float64Array(4);
  const s8: Float64Array = new Float64Array(8);
  const s16: Float64Array = new Float64Array(16);
  const s16b: Float64Array = new Float64Array(16);
  const s16c: Float64Array = new Float64Array(16);
  const s32: Float64Array = new Float64Array(32);
  const s32b: Float64Array = new Float64Array(32);
  const s48: Float64Array = new Float64Array(48);
  const s64: Float64Array = new Float64Array(64);
  let fin: Float64Array = new Float64Array(1152);
  let fin2: Float64Array = new Float64Array(1152);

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

  shewchukCrossProduct(bdx, bdy, cdx, cdy, bc);
  shewchukCrossProduct(cdx, cdy, adx, ady, ca);
  shewchukCrossProduct(adx, ady, bdx, bdy, ab);

  let finLen: number = shewchukSum(
    shewchukSum(
      shewchukSum(
        shewchukScale(shewchukScale(4, bc, adx, s8), s8, adx, s16),
        s16,
        shewchukScale(shewchukScale(4, bc, ady, s8), s8, ady, s16b),
        s16b,
        s32,
      ),
      s32,
      shewchukSum(
        shewchukScale(shewchukScale(4, ca, bdx, s8), s8, bdx, s16),
        s16,
        shewchukScale(shewchukScale(4, ca, bdy, s8), s8, bdy, s16b),
        s16b,
        s32b,
      ),
      s32b,
      s64,
    ),
    s64,
    shewchukSum(
      shewchukScale(shewchukScale(4, ab, cdx, s8), s8, cdx, s16),
      s16,
      shewchukScale(shewchukScale(4, ab, cdy, s8), s8, cdy, s16b),
      s16b,
      s32,
    ),
    s32,
    fin,
  );

  let det: number = shewchukEstimate(finLen, fin);
  let errbound: number = ICC_ERR_BOUND_B * permanent;
  if (det >= errbound || -det >= errbound) return det;

  let bvirt: number = ax - adx;
  const adxtail: number = ax - (adx + bvirt) + (bvirt - dx);
  bvirt = ay - ady;
  const adytail: number = ay - (ady + bvirt) + (bvirt - dy);
  bvirt = bx - bdx;
  const bdxtail: number = bx - (bdx + bvirt) + (bvirt - dx);
  bvirt = by - bdy;
  const bdytail: number = by - (bdy + bvirt) + (bvirt - dy);
  bvirt = cx - cdx;
  const cdxtail: number = cx - (cdx + bvirt) + (bvirt - dx);
  bvirt = cy - cdy;
  const cdytail: number = cy - (cdy + bvirt) + (bvirt - dy);

  if (
    adxtail === 0 &&
    bdxtail === 0 &&
    cdxtail === 0 &&
    adytail === 0 &&
    bdytail === 0 &&
    cdytail === 0
  )
    return det;

  errbound =
    ICC_ERR_BOUND_C * permanent + SHEWCHUK_RESULT_ERR_BOUND * Math.abs(det);
  det +=
    (adx * adx + ady * ady) *
      (bdx * cdytail + cdy * bdxtail - (bdy * cdxtail + cdx * bdytail)) +
    2 * (adx * adxtail + ady * adytail) * (bdx * cdy - bdy * cdx) +
    ((bdx * bdx + bdy * bdy) *
      (cdx * adytail + ady * cdxtail - (cdy * adxtail + adx * cdytail)) +
      2 * (bdx * bdxtail + bdy * bdytail) * (cdx * ady - cdy * adx)) +
    ((cdx * cdx + cdy * cdy) *
      (adx * bdytail + bdy * adxtail - (ady * bdxtail + bdx * adytail)) +
      2 * (cdx * cdxtail + cdy * cdytail) * (adx * bdy - ady * bdx));

  if (det >= errbound || -det >= errbound) return det;

  const aa: Float64Array = new Float64Array(4);
  const bb: Float64Array = new Float64Array(4);
  const cc: Float64Array = new Float64Array(4);
  const u: Float64Array = new Float64Array(4);
  const v: Float64Array = new Float64Array(4);
  const axtbc: Float64Array = new Float64Array(8);
  const aytbc: Float64Array = new Float64Array(8);
  const bxtca: Float64Array = new Float64Array(8);
  const bytca: Float64Array = new Float64Array(8);
  const cxtab: Float64Array = new Float64Array(8);
  const cytab: Float64Array = new Float64Array(8);
  const abt: Float64Array = new Float64Array(8);
  const bct: Float64Array = new Float64Array(8);
  const cat: Float64Array = new Float64Array(8);
  const abtt: Float64Array = new Float64Array(4);
  const bctt: Float64Array = new Float64Array(4);
  const catt: Float64Array = new Float64Array(4);

  let axtbcLen: number = 0;
  let aytbcLen: number = 0;
  let bxtcaLen: number = 0;
  let bytcaLen: number = 0;
  let cxtabLen: number = 0;
  let cytabLen: number = 0;

  if (bdxtail !== 0 || bdytail !== 0 || cdxtail !== 0 || cdytail !== 0)
    shewchukSquareSum(adx, ady, aa);
  if (cdxtail !== 0 || cdytail !== 0 || adxtail !== 0 || adytail !== 0)
    shewchukSquareSum(bdx, bdy, bb);
  if (adxtail !== 0 || adytail !== 0 || bdxtail !== 0 || bdytail !== 0)
    shewchukSquareSum(cdx, cdy, cc);

  if (adxtail !== 0) {
    axtbcLen = shewchukScale(4, bc, adxtail, axtbc);
    finLen = finAdd(
      finLen,
      shewchukSumThree(
        shewchukScale(axtbcLen, axtbc, 2 * adx, s16),
        s16,
        shewchukScale(shewchukScale(4, cc, adxtail, s8), s8, bdy, s16b),
        s16b,
        shewchukScale(shewchukScale(4, bb, adxtail, s8), s8, -cdy, s16c),
        s16c,
        s32,
        s48,
      ),
      s48,
    );
  }
  if (adytail !== 0) {
    aytbcLen = shewchukScale(4, bc, adytail, aytbc);
    finLen = finAdd(
      finLen,
      shewchukSumThree(
        shewchukScale(aytbcLen, aytbc, 2 * ady, s16),
        s16,
        shewchukScale(shewchukScale(4, bb, adytail, s8), s8, cdx, s16b),
        s16b,
        shewchukScale(shewchukScale(4, cc, adytail, s8), s8, -bdx, s16c),
        s16c,
        s32,
        s48,
      ),
      s48,
    );
  }
  if (bdxtail !== 0) {
    bxtcaLen = shewchukScale(4, ca, bdxtail, bxtca);
    finLen = finAdd(
      finLen,
      shewchukSumThree(
        shewchukScale(bxtcaLen, bxtca, 2 * bdx, s16),
        s16,
        shewchukScale(shewchukScale(4, aa, bdxtail, s8), s8, cdy, s16b),
        s16b,
        shewchukScale(shewchukScale(4, cc, bdxtail, s8), s8, -ady, s16c),
        s16c,
        s32,
        s48,
      ),
      s48,
    );
  }
  if (bdytail !== 0) {
    bytcaLen = shewchukScale(4, ca, bdytail, bytca);
    finLen = finAdd(
      finLen,
      shewchukSumThree(
        shewchukScale(bytcaLen, bytca, 2 * bdy, s16),
        s16,
        shewchukScale(shewchukScale(4, cc, bdytail, s8), s8, adx, s16b),
        s16b,
        shewchukScale(shewchukScale(4, aa, bdytail, s8), s8, -cdx, s16c),
        s16c,
        s32,
        s48,
      ),
      s48,
    );
  }
  if (cdxtail !== 0) {
    cxtabLen = shewchukScale(4, ab, cdxtail, cxtab);
    finLen = finAdd(
      finLen,
      shewchukSumThree(
        shewchukScale(cxtabLen, cxtab, 2 * cdx, s16),
        s16,
        shewchukScale(shewchukScale(4, bb, cdxtail, s8), s8, ady, s16b),
        s16b,
        shewchukScale(shewchukScale(4, aa, cdxtail, s8), s8, -bdy, s16c),
        s16c,
        s32,
        s48,
      ),
      s48,
    );
  }
  if (cdytail !== 0) {
    cytabLen = shewchukScale(4, ab, cdytail, cytab);
    finLen = finAdd(
      finLen,
      shewchukSumThree(
        shewchukScale(cytabLen, cytab, 2 * cdy, s16),
        s16,
        shewchukScale(shewchukScale(4, aa, cdytail, s8), s8, bdx, s16b),
        s16b,
        shewchukScale(shewchukScale(4, bb, cdytail, s8), s8, -adx, s16c),
        s16c,
        s32,
        s48,
      ),
      s48,
    );
  }

  if (adxtail !== 0 || adytail !== 0) {
    let bctLen: number;
    let bcttLen: number;
    if (bdxtail !== 0 || bdytail !== 0 || cdxtail !== 0 || cdytail !== 0) {
      shewchukTwoProductSum(bdxtail, cdy, bdx, cdytail, u);
      shewchukTwoProductSum(cdxtail, -bdy, cdx, -bdytail, v);
      bctLen = shewchukSum(4, u, 4, v, bct);
      shewchukCrossProduct(bdxtail, bdytail, cdxtail, cdytail, bctt);
      bcttLen = 4;
    } else {
      bct[0] = 0;
      bctLen = 1;
      bctt[0] = 0;
      bcttLen = 1;
    }
    if (adxtail !== 0) {
      const len: number = shewchukScale(bctLen, bct, adxtail, s16c);
      finLen = finAdd(
        finLen,
        shewchukSum(
          shewchukScale(axtbcLen, axtbc, adxtail, s16),
          s16,
          shewchukScale(len, s16c, 2 * adx, s32),
          s32,
          s48,
        ),
        s48,
      );
      const len2: number = shewchukScale(bcttLen, bctt, adxtail, s8);
      finLen = finAdd(
        finLen,
        shewchukSumThree(
          shewchukScale(len2, s8, 2 * adx, s16),
          s16,
          shewchukScale(len2, s8, adxtail, s16b),
          s16b,
          shewchukScale(len, s16c, adxtail, s32),
          s32,
          s32b,
          s64,
        ),
        s64,
      );
      if (bdytail !== 0)
        finLen = finAdd(
          finLen,
          shewchukScale(shewchukScale(4, cc, adxtail, s8), s8, bdytail, s16),
          s16,
        );
      if (cdytail !== 0)
        finLen = finAdd(
          finLen,
          shewchukScale(shewchukScale(4, bb, -adxtail, s8), s8, cdytail, s16),
          s16,
        );
    }
    if (adytail !== 0) {
      const len: number = shewchukScale(bctLen, bct, adytail, s16c);
      finLen = finAdd(
        finLen,
        shewchukSum(
          shewchukScale(aytbcLen, aytbc, adytail, s16),
          s16,
          shewchukScale(len, s16c, 2 * ady, s32),
          s32,
          s48,
        ),
        s48,
      );
      const len2: number = shewchukScale(bcttLen, bctt, adytail, s8);
      finLen = finAdd(
        finLen,
        shewchukSumThree(
          shewchukScale(len2, s8, 2 * ady, s16),
          s16,
          shewchukScale(len2, s8, adytail, s16b),
          s16b,
          shewchukScale(len, s16c, adytail, s32),
          s32,
          s32b,
          s64,
        ),
        s64,
      );
    }
  }

  if (bdxtail !== 0 || bdytail !== 0) {
    let catLen: number;
    let cattLen: number;
    if (cdxtail !== 0 || cdytail !== 0 || adxtail !== 0 || adytail !== 0) {
      shewchukTwoProductSum(cdxtail, ady, cdx, adytail, u);
      shewchukTwoProductSum(adxtail, -cdy, adx, -cdytail, v);
      catLen = shewchukSum(4, u, 4, v, cat);
      shewchukCrossProduct(cdxtail, cdytail, adxtail, adytail, catt);
      cattLen = 4;
    } else {
      cat[0] = 0;
      catLen = 1;
      catt[0] = 0;
      cattLen = 1;
    }
    if (bdxtail !== 0) {
      const len: number = shewchukScale(catLen, cat, bdxtail, s16c);
      finLen = finAdd(
        finLen,
        shewchukSum(
          shewchukScale(bxtcaLen, bxtca, bdxtail, s16),
          s16,
          shewchukScale(len, s16c, 2 * bdx, s32),
          s32,
          s48,
        ),
        s48,
      );
      const len2: number = shewchukScale(cattLen, catt, bdxtail, s8);
      finLen = finAdd(
        finLen,
        shewchukSumThree(
          shewchukScale(len2, s8, 2 * bdx, s16),
          s16,
          shewchukScale(len2, s8, bdxtail, s16b),
          s16b,
          shewchukScale(len, s16c, bdxtail, s32),
          s32,
          s32b,
          s64,
        ),
        s64,
      );
      if (cdytail !== 0)
        finLen = finAdd(
          finLen,
          shewchukScale(shewchukScale(4, aa, bdxtail, s8), s8, cdytail, s16),
          s16,
        );
      if (adytail !== 0)
        finLen = finAdd(
          finLen,
          shewchukScale(shewchukScale(4, cc, -bdxtail, s8), s8, adytail, s16),
          s16,
        );
    }
    if (bdytail !== 0) {
      const len: number = shewchukScale(catLen, cat, bdytail, s16c);
      finLen = finAdd(
        finLen,
        shewchukSum(
          shewchukScale(bytcaLen, bytca, bdytail, s16),
          s16,
          shewchukScale(len, s16c, 2 * bdy, s32),
          s32,
          s48,
        ),
        s48,
      );
      const len2: number = shewchukScale(cattLen, catt, bdytail, s8);
      finLen = finAdd(
        finLen,
        shewchukSumThree(
          shewchukScale(len2, s8, 2 * bdy, s16),
          s16,
          shewchukScale(len2, s8, bdytail, s16b),
          s16b,
          shewchukScale(len, s16c, bdytail, s32),
          s32,
          s32b,
          s64,
        ),
        s64,
      );
    }
  }

  if (cdxtail !== 0 || cdytail !== 0) {
    let abtLen: number;
    let abttLen: number;
    if (adxtail !== 0 || adytail !== 0 || bdxtail !== 0 || bdytail !== 0) {
      shewchukTwoProductSum(adxtail, bdy, adx, bdytail, u);
      shewchukTwoProductSum(bdxtail, -ady, bdx, -adytail, v);
      abtLen = shewchukSum(4, u, 4, v, abt);
      shewchukCrossProduct(adxtail, adytail, bdxtail, bdytail, abtt);
      abttLen = 4;
    } else {
      abt[0] = 0;
      abtLen = 1;
      abtt[0] = 0;
      abttLen = 1;
    }
    if (cdxtail !== 0) {
      const len: number = shewchukScale(abtLen, abt, cdxtail, s16c);
      finLen = finAdd(
        finLen,
        shewchukSum(
          shewchukScale(cxtabLen, cxtab, cdxtail, s16),
          s16,
          shewchukScale(len, s16c, 2 * cdx, s32),
          s32,
          s48,
        ),
        s48,
      );
      const len2: number = shewchukScale(abttLen, abtt, cdxtail, s8);
      finLen = finAdd(
        finLen,
        shewchukSumThree(
          shewchukScale(len2, s8, 2 * cdx, s16),
          s16,
          shewchukScale(len2, s8, cdxtail, s16b),
          s16b,
          shewchukScale(len, s16c, cdxtail, s32),
          s32,
          s32b,
          s64,
        ),
        s64,
      );
      if (adytail !== 0)
        finLen = finAdd(
          finLen,
          shewchukScale(shewchukScale(4, bb, cdxtail, s8), s8, adytail, s16),
          s16,
        );
      if (bdytail !== 0)
        finLen = finAdd(
          finLen,
          shewchukScale(shewchukScale(4, aa, -cdxtail, s8), s8, bdytail, s16),
          s16,
        );
    }
    if (cdytail !== 0) {
      const len: number = shewchukScale(abtLen, abt, cdytail, s16c);
      finLen = finAdd(
        finLen,
        shewchukSum(
          shewchukScale(cytabLen, cytab, cdytail, s16),
          s16,
          shewchukScale(len, s16c, 2 * cdy, s32),
          s32,
          s48,
        ),
        s48,
      );
      const len2: number = shewchukScale(abttLen, abtt, cdytail, s8);
      finLen = finAdd(
        finLen,
        shewchukSumThree(
          shewchukScale(len2, s8, 2 * cdy, s16),
          s16,
          shewchukScale(len2, s8, cdytail, s16b),
          s16b,
          shewchukScale(len, s16c, cdytail, s32),
          s32,
          s32b,
          s64,
        ),
        s64,
      );
    }
  }

  return fin[finLen - 1]!;
}
