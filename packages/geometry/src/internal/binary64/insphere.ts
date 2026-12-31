import { powerOfTwo } from "./binary64Operations/powerOfTwo";
import { dyadicDeterminantToBinary64 } from "./dyadicDeterminantToBinary64";
import { exactInsphereBigInt } from "./exactInsphereBigInt";
import { SHEWCHUK_EPSILON } from "./shewchuk/SHEWCHUK_EPSILON";
import { SHEWCHUK_RESULT_ERR_BOUND } from "./shewchuk/SHEWCHUK_RESULT_ERR_BOUND";
import { shewchukCrossProduct } from "./shewchuk/shewchukCrossProduct";
import { shewchukEstimate } from "./shewchuk/shewchukEstimate";
import { shewchukNegate } from "./shewchuk/shewchukNegate";
import { shewchukScale } from "./shewchuk/shewchukScale";
import { shewchukSum } from "./shewchuk/shewchukSum";
import { shewchukSumThree } from "./shewchuk/shewchukSumThree";
import { rescaleDeterminant } from "./rescaleDeterminant";
import { scaleByPowerOfTwo } from "./scaleByPowerOfTwo";
import { uniformPredicateShift } from "./uniformPredicateShift";

const ISP_ERR_BOUND_A: number = (16 +
  224 * SHEWCHUK_EPSILON) *
  SHEWCHUK_EPSILON;
const ISP_ERR_BOUND_B: number = (5 + 72 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON;
const ISP_ERR_BOUND_C: number =
  (71 + 1408 * SHEWCHUK_EPSILON) * SHEWCHUK_EPSILON * SHEWCHUK_EPSILON;
// Degree-5 lifted determinant: nonzero inputs and differences in [2^-150, 2^180]
// keep every Stage A-D intermediate, error tail, and permanent normal and finite.
const ISP_SAFE_MIN: number = powerOfTwo(-150);
const ISP_SAFE_MAX: number = powerOfTwo(180);
const ISP_FAST_PERM_MIN: number = powerOfTwo(-400);
const ISP_FAST_PERM_MAX: number = powerOfTwo(900);
const ISP_FAST_LIFT_MAX: number = powerOfTwo(360);
const ISP_UNDERFLOW_SLACK: number = powerOfTwo(-520);

/**
 * Exact adaptive-precision 3D insphere predicate (Shewchuk 1997).
 *
 * When `orient3d(a, b, c, d) > 0`, returns a positive value if `e` lies
 * strictly inside the circumsphere of `(a, b, c, d)`, negative if outside,
 * and `0` if cospherical. Reversing the orientation of `(a, b, c, d)` reverses
 * the sign (so for positive right-hand tetrahedron volume `orient3d < 0`,
 * strictly inside is negative). The Stage-A fast filter uses stack-local
 * scalars only with zero heap allocations and zero module-level mutable
 * scratch arrays.
 *
 * @reference [robust-predicates](https://github.com/mourner/robust-predicates): the
 * adaptive insphere test
 */
export function insphere(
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
  ex: number,
  ey: number,
  ez: number,
): number {
  const aex: number = ax - ex;
  const bex: number = bx - ex;
  const cex: number = cx - ex;
  const dex: number = dx - ex;
  const aey: number = ay - ey;
  const bey: number = by - ey;
  const cey: number = cy - ey;
  const dey: number = dy - ey;
  const aez: number = az - ez;
  const bez: number = bz - ez;
  const cez: number = cz - ez;
  const dez: number = dz - ez;

  const aexbey: number = aex * bey;
  const bexaey: number = bex * aey;
  const ab: number = aexbey - bexaey;
  const bexcey: number = bex * cey;
  const cexbey: number = cex * bey;
  const bc: number = bexcey - cexbey;
  const cexdey: number = cex * dey;
  const dexcey: number = dex * cey;
  const cd: number = cexdey - dexcey;
  const dexaey: number = dex * aey;
  const aexdey: number = aex * dey;
  const da: number = dexaey - aexdey;
  const aexcey: number = aex * cey;
  const cexaey: number = cex * aey;
  const ac: number = aexcey - cexaey;
  const bexdey: number = bex * dey;
  const dexbey: number = dex * bey;
  const bd: number = bexdey - dexbey;

  const alift: number = aex * aex + aey * aey + aez * aez;
  const blift: number = bex * bex + bey * bey + bez * bez;
  const clift: number = cex * cex + cey * cey + cez * cez;
  const dlift: number = dex * dex + dey * dey + dez * dez;

  const det: number =
    dlift * (aez * bc - bez * ac + cez * ab) -
    clift * (dez * ab + aez * bd + bez * da) +
    (blift * (cez * da + dez * ac + aez * cd) -
      alift * (bez * cd - cez * bd + dez * bc));

  const aezplus: number = Math.abs(aez);
  const bezplus: number = Math.abs(bez);
  const cezplus: number = Math.abs(cez);
  const dezplus: number = Math.abs(dez);
  const aexbeyplus: number = Math.abs(aexbey) + Math.abs(bexaey);
  const bexceyplus: number = Math.abs(bexcey) + Math.abs(cexbey);
  const cexdeyplus: number = Math.abs(cexdey) + Math.abs(dexcey);
  const dexaeyplus: number = Math.abs(dexaey) + Math.abs(aexdey);
  const aexceyplus: number = Math.abs(aexcey) + Math.abs(cexaey);
  const bexdeyplus: number = Math.abs(bexdey) + Math.abs(dexbey);
  const permanent: number =
    (cexdeyplus * bezplus +
      bexdeyplus * cezplus +
      bexceyplus * dezplus) * alift +
    (dexaeyplus * cezplus +
      aexceyplus * dezplus +
      cexdeyplus * aezplus) * blift +
    (aexbeyplus * dezplus +
      bexdeyplus * aezplus +
      dexaeyplus * bezplus) * clift +
    (bexceyplus * aezplus +
      aexceyplus * bezplus +
      aexbeyplus * cezplus) * dlift;

  if (
    permanent > ISP_FAST_PERM_MIN &&
    permanent < ISP_FAST_PERM_MAX &&
    alift + blift + clift + dlift < ISP_FAST_LIFT_MAX &&
    aezplus + bezplus + cezplus + dezplus < ISP_SAFE_MAX
  ) {
    const errbound: number =
      ISP_ERR_BOUND_A * permanent + ISP_UNDERFLOW_SLACK;
    if (det > errbound || -det > errbound) return det;
  }

  if (
    unsafeInsphereScalar(ax) || unsafeInsphereScalar(ay) || unsafeInsphereScalar(az) ||
    unsafeInsphereScalar(bx) || unsafeInsphereScalar(by) || unsafeInsphereScalar(bz) ||
    unsafeInsphereScalar(cx) || unsafeInsphereScalar(cy) || unsafeInsphereScalar(cz) ||
    unsafeInsphereScalar(dx) || unsafeInsphereScalar(dy) || unsafeInsphereScalar(dz) ||
    unsafeInsphereScalar(ex) || unsafeInsphereScalar(ey) || unsafeInsphereScalar(ez) ||
    unsafeInsphereScalar(aex) || unsafeInsphereScalar(bex) || unsafeInsphereScalar(cex) || unsafeInsphereScalar(dex) ||
    unsafeInsphereScalar(aey) || unsafeInsphereScalar(bey) || unsafeInsphereScalar(cey) || unsafeInsphereScalar(dey) ||
    unsafeInsphereScalar(aez) || unsafeInsphereScalar(bez) || unsafeInsphereScalar(cez) || unsafeInsphereScalar(dez)
  ) {
    return insphereExtreme(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ex, ey, ez);
  }

  // No product underflows here, so each exact term is zero, as with two equal points or
  // all points in a plane along two axes.
  if (permanent === 0) return 0;

  const errbound: number = ISP_ERR_BOUND_A * permanent;
  if (det > errbound || -det > errbound) return det;

  return insphereAdapt(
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
    ex,
    ey,
    ez,
    permanent,
  );
}

function insphereExtreme(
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
  ex: number,
  ey: number,
  ez: number,
): number {
  let minNonZero: number = Infinity;
  let maxAbs: number = 0;
  for (const v of [ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ex, ey, ez]) {
    const mag: number = v < 0 ? -v : v;
    if (mag > 0) {
      if (mag < minNonZero) minNonZero = mag;
      if (mag > maxAbs) maxAbs = mag;
    }
  }
  const shift: number | null = uniformPredicateShift(minNonZero, maxAbs, 95);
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
    const sex: number = scaleByPowerOfTwo(ex, shift);
    const sey: number = scaleByPowerOfTwo(ey, shift);
    const sez: number = scaleByPowerOfTwo(ez, shift);
    const aex: number = sax - sex;
    const bex: number = sbx - sex;
    const cex: number = scx - sex;
    const dex: number = sdx - sex;
    const aey: number = say - sey;
    const bey: number = sby - sey;
    const cey: number = scy - sey;
    const dey: number = sdy - sey;
    const aez: number = saz - sez;
    const bez: number = sbz - sez;
    const cez: number = scz - sez;
    const dez: number = sdz - sez;
    const aexbey: number = aex * bey;
    const bexaey: number = bex * aey;
    const ab: number = aexbey - bexaey;
    const bexcey: number = bex * cey;
    const cexbey: number = cex * bey;
    const bc: number = bexcey - cexbey;
    const cexdey: number = cex * dey;
    const dexcey: number = dex * cey;
    const cd: number = cexdey - dexcey;
    const dexaey: number = dex * aey;
    const aexdey: number = aex * dey;
    const da: number = dexaey - aexdey;
    const aexcey: number = aex * cey;
    const cexaey: number = cex * aey;
    const ac: number = aexcey - cexaey;
    const bexdey: number = bex * dey;
    const dexbey: number = dex * bey;
    const bd: number = bexdey - dexbey;
    const alift: number = aex * aex + aey * aey + aez * aez;
    const blift: number = bex * bex + bey * bey + bez * bez;
    const clift: number = cex * cex + cey * cey + cez * cez;
    const dlift: number = dex * dex + dey * dey + dez * dez;
    const det: number =
      dlift * (aez * bc - bez * ac + cez * ab) -
      clift * (dez * ab + aez * bd + bez * da) +
      (blift * (cez * da + dez * ac + aez * cd) -
        alift * (bez * cd - cez * bd + dez * bc));
    const aezplus: number = Math.abs(aez);
    const bezplus: number = Math.abs(bez);
    const cezplus: number = Math.abs(cez);
    const dezplus: number = Math.abs(dez);
    const permanent: number =
      ((Math.abs(cexdey) + Math.abs(dexcey)) * bezplus +
        (Math.abs(bexdey) + Math.abs(dexbey)) * cezplus +
        (Math.abs(bexcey) + Math.abs(cexbey)) * dezplus) * alift +
      ((Math.abs(dexaey) + Math.abs(aexdey)) * cezplus +
        (Math.abs(aexcey) + Math.abs(cexaey)) * dezplus +
        (Math.abs(cexdey) + Math.abs(dexcey)) * aezplus) * blift +
      ((Math.abs(aexbey) + Math.abs(bexaey)) * dezplus +
        (Math.abs(bexdey) + Math.abs(dexbey)) * aezplus +
        (Math.abs(dexaey) + Math.abs(aexdey)) * bezplus) * clift +
      ((Math.abs(bexcey) + Math.abs(cexbey)) * aezplus +
        (Math.abs(aexcey) + Math.abs(cexaey)) * bezplus +
        (Math.abs(aexbey) + Math.abs(bexaey)) * cezplus) * dlift;
    const errbound: number = ISP_ERR_BOUND_A * permanent;
    const scaledDet: number =
      permanent === 0
        ? 0
        : det > errbound || -det > errbound
          ? det
          : insphereAdapt(
              sax, say, saz, sbx, sby, sbz, scx, scy, scz, sdx, sdy, sdz, sex, sey, sez, permanent,
            );
    return rescaleDeterminant(scaledDet, -5 * shift);
  }
  const exact = exactInsphereBigInt(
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
    ex,
    ey,
    ez,
  );
  return dyadicDeterminantToBinary64(exact.det, exact.exponent);
}

function unsafeInsphereScalar(value: number): boolean {
  if (value === 0) return false;
  const mag: number = value < 0 ? -value : value;
  return mag < ISP_SAFE_MIN || mag > ISP_SAFE_MAX;
}

function sumThreeScale(
  a: Float64Array,
  b: Float64Array,
  c: Float64Array,
  az: number,
  bz: number,
  cz: number,
  s8: Float64Array,
  s8b: Float64Array,
  s8c: Float64Array,
  s16: Float64Array,
  out: Float64Array,
): number {
  return shewchukSumThree(
    shewchukScale(4, a, az, s8),
    s8,
    shewchukScale(4, b, bz, s8b),
    s8b,
    shewchukScale(4, c, cz, s8c),
    s8c,
    s16,
    out,
  );
}

// One spare per stage. A nested call receives separate storage, and
// clearing the backing array also resets unused expansion tails.
let spareExact: ReturnType<typeof createExactBuffers> | undefined;

function insphereExact(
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
  ex: number,
  ey: number,
  ez: number,
): number {
  const buffers = spareExact ?? createExactBuffers();
  spareExact = undefined;
  try {
    return evaluateExact(buffers, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ex, ey, ez);
  } finally {
    buffers.storage.fill(0);
    spareExact = buffers;
  }
}

function createExactBuffers() {
  const storage = new Float64Array(22208);
  let offset = 0;
  function take(length: number): Float64Array {
    const start = offset;
    offset += length;
    return storage.subarray(start, offset);
  }
  return {
    storage,
    ab: take(4),
    bc: take(4),
    cd: take(4),
    de: take(4),
    ea: take(4),
    ac: take(4),
    bd: take(4),
    ce: take(4),
    da: take(4),
    eb: take(4),
    abc: take(24),
    bcd: take(24),
    cde: take(24),
    dea: take(24),
    eab: take(24),
    abd: take(24),
    bce: take(24),
    cda: take(24),
    deb: take(24),
    eac: take(24),
    adet: take(1152),
    bdet: take(1152),
    cdet: take(1152),
    ddet: take(1152),
    edet: take(1152),
    abdet: take(2304),
    cddet: take(2304),
    cdedet: take(3456),
    deter: take(5760),
    s8: take(8),
    s8b: take(8),
    s8c: take(8),
    s16: take(16),
    s48: take(48),
    s48b: take(48),
    s96: take(96),
    s192: take(192),
    s384x: take(384),
    s384y: take(384),
    s384z: take(384),
    s768: take(768),
  };
}

function evaluateExact(
  buffers: ReturnType<typeof createExactBuffers>,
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
  ex: number,
  ey: number,
  ez: number,
): number {
  const ab: Float64Array = buffers.ab;
  const bc: Float64Array = buffers.bc;
  const cd: Float64Array = buffers.cd;
  const de: Float64Array = buffers.de;
  const ea: Float64Array = buffers.ea;
  const ac: Float64Array = buffers.ac;
  const bd: Float64Array = buffers.bd;
  const ce: Float64Array = buffers.ce;
  const da: Float64Array = buffers.da;
  const eb: Float64Array = buffers.eb;

  const abc: Float64Array = buffers.abc;
  const bcd: Float64Array = buffers.bcd;
  const cde: Float64Array = buffers.cde;
  const dea: Float64Array = buffers.dea;
  const eab: Float64Array = buffers.eab;
  const abd: Float64Array = buffers.abd;
  const bce: Float64Array = buffers.bce;
  const cda: Float64Array = buffers.cda;
  const deb: Float64Array = buffers.deb;
  const eac: Float64Array = buffers.eac;

  const adet: Float64Array = buffers.adet;
  const bdet: Float64Array = buffers.bdet;
  const cdet: Float64Array = buffers.cdet;
  const ddet: Float64Array = buffers.ddet;
  const edet: Float64Array = buffers.edet;
  const abdet: Float64Array = buffers.abdet;
  const cddet: Float64Array = buffers.cddet;
  const cdedet: Float64Array = buffers.cdedet;
  const deter: Float64Array = buffers.deter;

  const s8: Float64Array = buffers.s8;
  const s8b: Float64Array = buffers.s8b;
  const s8c: Float64Array = buffers.s8c;
  const s16: Float64Array = buffers.s16;
  const s48: Float64Array = buffers.s48;
  const s48b: Float64Array = buffers.s48b;
  const s96: Float64Array = buffers.s96;
  const s192: Float64Array = buffers.s192;
  const s384x: Float64Array = buffers.s384x;
  const s384y: Float64Array = buffers.s384y;
  const s384z: Float64Array = buffers.s384z;
  const s768: Float64Array = buffers.s768;

  function liftExact(
    alen: number,
    a: Float64Array,
    blen: number,
    b: Float64Array,
    clen: number,
    c: Float64Array,
    dlen: number,
    d: Float64Array,
    x: number,
    y: number,
    z: number,
    out: Float64Array,
  ): number {
    const len: number = shewchukSum(
      shewchukSum(alen, a, blen, b, s48),
      s48,
      shewchukNegate(shewchukSum(clen, c, dlen, d, s48b), s48b),
      s48b,
      s96,
    );
    return shewchukSumThree(
      shewchukScale(shewchukScale(len, s96, x, s192), s192, x, s384x),
      s384x,
      shewchukScale(shewchukScale(len, s96, y, s192), s192, y, s384y),
      s384y,
      shewchukScale(shewchukScale(len, s96, z, s192), s192, z, s384z),
      s384z,
      s768,
      out,
    );
  }

  shewchukCrossProduct(ax, ay, bx, by, ab);
  shewchukCrossProduct(bx, by, cx, cy, bc);
  shewchukCrossProduct(cx, cy, dx, dy, cd);
  shewchukCrossProduct(dx, dy, ex, ey, de);
  shewchukCrossProduct(ex, ey, ax, ay, ea);
  shewchukCrossProduct(ax, ay, cx, cy, ac);
  shewchukCrossProduct(bx, by, dx, dy, bd);
  shewchukCrossProduct(cx, cy, ex, ey, ce);
  shewchukCrossProduct(dx, dy, ax, ay, da);
  shewchukCrossProduct(ex, ey, bx, by, eb);

  const abcLen: number = sumThreeScale(
    ab,
    bc,
    ac,
    cz,
    az,
    -bz,
    s8,
    s8b,
    s8c,
    s16,
    abc,
  );
  const bcdLen: number = sumThreeScale(
    bc,
    cd,
    bd,
    dz,
    bz,
    -cz,
    s8,
    s8b,
    s8c,
    s16,
    bcd,
  );
  const cdeLen: number = sumThreeScale(
    cd,
    de,
    ce,
    ez,
    cz,
    -dz,
    s8,
    s8b,
    s8c,
    s16,
    cde,
  );
  const deaLen: number = sumThreeScale(
    de,
    ea,
    da,
    az,
    dz,
    -ez,
    s8,
    s8b,
    s8c,
    s16,
    dea,
  );
  const eabLen: number = sumThreeScale(
    ea,
    ab,
    eb,
    bz,
    ez,
    -az,
    s8,
    s8b,
    s8c,
    s16,
    eab,
  );
  const abdLen: number = sumThreeScale(
    ab,
    bd,
    da,
    dz,
    az,
    bz,
    s8,
    s8b,
    s8c,
    s16,
    abd,
  );
  const bceLen: number = sumThreeScale(
    bc,
    ce,
    eb,
    ez,
    bz,
    cz,
    s8,
    s8b,
    s8c,
    s16,
    bce,
  );
  const cdaLen: number = sumThreeScale(
    cd,
    da,
    ac,
    az,
    cz,
    dz,
    s8,
    s8b,
    s8c,
    s16,
    cda,
  );
  const debLen: number = sumThreeScale(
    de,
    eb,
    bd,
    bz,
    dz,
    ez,
    s8,
    s8b,
    s8c,
    s16,
    deb,
  );
  const eacLen: number = sumThreeScale(
    ea,
    ac,
    ce,
    cz,
    ez,
    az,
    s8,
    s8b,
    s8c,
    s16,
    eac,
  );

  const deterLen: number = shewchukSumThree(
    liftExact(
      cdeLen,
      cde,
      bceLen,
      bce,
      debLen,
      deb,
      bcdLen,
      bcd,
      ax,
      ay,
      az,
      adet,
    ),
    adet,
    liftExact(
      deaLen,
      dea,
      cdaLen,
      cda,
      eacLen,
      eac,
      cdeLen,
      cde,
      bx,
      by,
      bz,
      bdet,
    ),
    bdet,
    shewchukSumThree(
      liftExact(
        eabLen,
        eab,
        debLen,
        deb,
        abdLen,
        abd,
        deaLen,
        dea,
        cx,
        cy,
        cz,
        cdet,
      ),
      cdet,
      liftExact(
        abcLen,
        abc,
        eacLen,
        eac,
        bceLen,
        bce,
        eabLen,
        eab,
        dx,
        dy,
        dz,
        ddet,
      ),
      ddet,
      liftExact(
        bcdLen,
        bcd,
        abdLen,
        abd,
        cdaLen,
        cda,
        abcLen,
        abc,
        ex,
        ey,
        ez,
        edet,
      ),
      edet,
      cddet,
      cdedet,
    ),
    cdedet,
    abdet,
    deter,
  );

  return deter[deterLen - 1]!;
}

// One spare per stage. A nested call receives separate storage, and
// clearing the backing array also resets unused expansion tails.
let spareAdapt: ReturnType<typeof createAdaptBuffers> | undefined;

function insphereAdapt(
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
  ex: number,
  ey: number,
  ez: number,
  permanent: number,
): number {
  const buffers = spareAdapt ?? createAdaptBuffers();
  spareAdapt = undefined;
  try {
    return evaluateAdapt(buffers, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ex, ey, ez, permanent);
  } finally {
    buffers.storage.fill(0);
    spareAdapt = buffers;
  }
}

function createAdaptBuffers() {
  const storage = new Float64Array(4072);
  let offset = 0;
  function take(length: number): Float64Array {
    const start = offset;
    offset += length;
    return storage.subarray(start, offset);
  }
  return {
    storage,
    ab: take(4),
    bc: take(4),
    cd: take(4),
    da: take(4),
    ac: take(4),
    bd: take(4),
    s8: take(8),
    s8b: take(8),
    s8c: take(8),
    s16: take(16),
    s24: take(24),
    s48: take(48),
    xdet: take(96),
    ydet: take(96),
    zdet: take(96),
    s192: take(192),
    adet: take(288),
    bdet: take(288),
    cdet: take(288),
    ddet: take(288),
    abdet: take(576),
    cddet: take(576),
    fin: take(1152),
  };
}

function evaluateAdapt(
  buffers: ReturnType<typeof createAdaptBuffers>,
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
  ex: number,
  ey: number,
  ez: number,
  permanent: number,
): number {
  const ab: Float64Array = buffers.ab;
  const bc: Float64Array = buffers.bc;
  const cd: Float64Array = buffers.cd;
  const da: Float64Array = buffers.da;
  const ac: Float64Array = buffers.ac;
  const bd: Float64Array = buffers.bd;

  const s8: Float64Array = buffers.s8;
  const s8b: Float64Array = buffers.s8b;
  const s8c: Float64Array = buffers.s8c;
  const s16: Float64Array = buffers.s16;
  const s24: Float64Array = buffers.s24;
  const s48: Float64Array = buffers.s48;
  const xdet: Float64Array = buffers.xdet;
  const ydet: Float64Array = buffers.ydet;
  const zdet: Float64Array = buffers.zdet;
  const s192: Float64Array = buffers.s192;

  const adet: Float64Array = buffers.adet;
  const bdet: Float64Array = buffers.bdet;
  const cdet: Float64Array = buffers.cdet;
  const ddet: Float64Array = buffers.ddet;
  const abdet: Float64Array = buffers.abdet;
  const cddet: Float64Array = buffers.cddet;
  const fin: Float64Array = buffers.fin;

  function liftAdapt(
    a: Float64Array,
    b: Float64Array,
    c: Float64Array,
    azv: number,
    bzv: number,
    czv: number,
    x: number,
    y: number,
    z: number,
    out: Float64Array,
  ): number {
    const len: number = sumThreeScale(
      a,
      b,
      c,
      azv,
      bzv,
      czv,
      s8,
      s8b,
      s8c,
      s16,
      s24,
    );
    return shewchukSumThree(
      shewchukScale(shewchukScale(len, s24, x, s48), s48, x, xdet),
      xdet,
      shewchukScale(shewchukScale(len, s24, y, s48), s48, y, ydet),
      ydet,
      shewchukScale(shewchukScale(len, s24, z, s48), s48, z, zdet),
      zdet,
      s192,
      out,
    );
  }

  const aex: number = ax - ex;
  const bex: number = bx - ex;
  const cex: number = cx - ex;
  const dex: number = dx - ex;
  const aey: number = ay - ey;
  const bey: number = by - ey;
  const cey: number = cy - ey;
  const dey: number = dy - ey;
  const aez: number = az - ez;
  const bez: number = bz - ez;
  const cez: number = cz - ez;
  const dez: number = dz - ez;

  if (
    unsafeInsphereScalar(ax) || unsafeInsphereScalar(ay) || unsafeInsphereScalar(az) ||
    unsafeInsphereScalar(bx) || unsafeInsphereScalar(by) || unsafeInsphereScalar(bz) ||
    unsafeInsphereScalar(cx) || unsafeInsphereScalar(cy) || unsafeInsphereScalar(cz) ||
    unsafeInsphereScalar(dx) || unsafeInsphereScalar(dy) || unsafeInsphereScalar(dz) ||
    unsafeInsphereScalar(ex) || unsafeInsphereScalar(ey) || unsafeInsphereScalar(ez) ||
    unsafeInsphereScalar(aex) || unsafeInsphereScalar(bex) || unsafeInsphereScalar(cex) || unsafeInsphereScalar(dex) ||
    unsafeInsphereScalar(aey) || unsafeInsphereScalar(bey) || unsafeInsphereScalar(cey) || unsafeInsphereScalar(dey) ||
    unsafeInsphereScalar(aez) || unsafeInsphereScalar(bez) || unsafeInsphereScalar(cez) || unsafeInsphereScalar(dez)
  ) {
    const exact = exactInsphereBigInt(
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
      ex,
      ey,
      ez,
    );
    return dyadicDeterminantToBinary64(exact.det, exact.exponent);
  }

  const ab3: number = shewchukCrossProduct(aex, aey, bex, bey, ab);
  const bc3: number = shewchukCrossProduct(bex, bey, cex, cey, bc);
  const cd3: number = shewchukCrossProduct(cex, cey, dex, dey, cd);
  const da3: number = shewchukCrossProduct(dex, dey, aex, aey, da);
  const ac3: number = shewchukCrossProduct(aex, aey, cex, cey, ac);
  const bd3: number = shewchukCrossProduct(bex, bey, dex, dey, bd);

  const finLen: number = shewchukSum(
    shewchukSum(
      shewchukNegate(
        liftAdapt(bc, cd, bd, dez, bez, -cez, aex, aey, aez, adet),
        adet,
      ),
      adet,
      liftAdapt(cd, da, ac, aez, cez, dez, bex, bey, bez, bdet),
      bdet,
      abdet,
    ),
    abdet,
    shewchukSum(
      shewchukNegate(
        liftAdapt(da, ab, bd, bez, dez, aez, cex, cey, cez, cdet),
        cdet,
      ),
      cdet,
      liftAdapt(ab, bc, ac, cez, aez, -bez, dex, dey, dez, ddet),
      ddet,
      cddet,
    ),
    cddet,
    fin,
  );

  let det: number = shewchukEstimate(finLen, fin);
  let errbound: number = ISP_ERR_BOUND_B * permanent;
  if (det >= errbound || -det >= errbound) return det;

  let bvirt: number = ax - aex;
  const aextail: number = ax - (aex + bvirt) + (bvirt - ex);
  bvirt = ay - aey;
  const aeytail: number = ay - (aey + bvirt) + (bvirt - ey);
  bvirt = az - aez;
  const aeztail: number = az - (aez + bvirt) + (bvirt - ez);
  bvirt = bx - bex;
  const bextail: number = bx - (bex + bvirt) + (bvirt - ex);
  bvirt = by - bey;
  const beytail: number = by - (bey + bvirt) + (bvirt - ey);
  bvirt = bz - bez;
  const beztail: number = bz - (bez + bvirt) + (bvirt - ez);
  bvirt = cx - cex;
  const cextail: number = cx - (cex + bvirt) + (bvirt - ex);
  bvirt = cy - cey;
  const ceytail: number = cy - (cey + bvirt) + (bvirt - ey);
  bvirt = cz - cez;
  const ceztail: number = cz - (cez + bvirt) + (bvirt - ez);
  bvirt = dx - dex;
  const dextail: number = dx - (dex + bvirt) + (bvirt - ex);
  bvirt = dy - dey;
  const deytail: number = dy - (dey + bvirt) + (bvirt - ey);
  bvirt = dz - dez;
  const deztail: number = dz - (dez + bvirt) + (bvirt - ez);

  if (
    aextail === 0 &&
    aeytail === 0 &&
    aeztail === 0 &&
    bextail === 0 &&
    beytail === 0 &&
    beztail === 0 &&
    cextail === 0 &&
    ceytail === 0 &&
    ceztail === 0 &&
    dextail === 0 &&
    deytail === 0 &&
    deztail === 0
  )
    return det;

  errbound =
    ISP_ERR_BOUND_C * permanent + SHEWCHUK_RESULT_ERR_BOUND * Math.abs(det);

  const abeps: number = aex * beytail + bey * aextail -
    (aey * bextail +
    bex * aeytail);
  const bceps: number = bex * ceytail + cey * bextail -
    (bey * cextail +
    cex * beytail);
  const cdeps: number = cex * deytail + dey * cextail -
    (cey * dextail +
    dex * ceytail);
  const daeps: number = dex * aeytail + aey * dextail -
    (dey * aextail +
    aex * deytail);
  const aceps: number = aex * ceytail + cey * aextail -
    (aey * cextail +
    cex * aeytail);
  const bdeps: number = bex * deytail + dey * bextail -
    (bey * dextail +
    dex * beytail);
  det +=
    (bex * bex + bey * bey + bez * bez) *
      (cez * daeps +
        dez * aceps +
        aez * cdeps +
        (ceztail * da3 +
        deztail * ac3 +
        aeztail * cd3)) +
    (dex * dex + dey * dey + dez * dez) *
      (aez * bceps - bez * aceps +
        cez * abeps +
        (aeztail * bc3 - beztail * ac3 +
        ceztail * ab3)) -
    ((aex * aex + aey * aey + aez * aez) *
      (bez * cdeps - cez * bdeps +
        dez * bceps +
        (beztail * cd3 - ceztail * bd3 +
        deztail * bc3)) +
      (cex * cex + cey * cey + cez * cez) *
        (dez * abeps +
          aez * bdeps +
          bez * daeps +
          (deztail * ab3 +
          aeztail * bd3 +
          beztail * da3))) +
    2 *
      ((bex * bextail +
        bey * beytail +
        bez * beztail) * (cez * da3 +
        dez * ac3 +
        aez * cd3) +
        (dex * dextail +
          dey * deytail +
          dez * deztail) * (aez * bc3 - bez * ac3 +
          cez * ab3) -
        ((aex * aextail +
          aey * aeytail +
          aez * aeztail) * (bez * cd3 - cez * bd3 +
          dez * bc3) +
          (cex * cextail +
            cey * ceytail +
            cez * ceztail) * (dez * ab3 +
            aez * bd3 +
            bez * da3)));

  if (det >= errbound || -det >= errbound) return det;

  return insphereExact(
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
    ex,
    ey,
    ez,
  );
}
