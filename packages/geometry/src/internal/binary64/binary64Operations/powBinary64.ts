// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 2597-2909
// (`v8::base::ieee754::legacy::pow`), which is adapted from fdlibm
// (http://www.netlib.org/fdlibm) `e_pow.c` and `s_scalbn.c`.
//
// ====================================================
// Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
//
// Developed at SunSoft, a Sun Microsystems, Inc. business.
// Permission to use, copy, modify, and distribute this
// software is freely granted, provided that this notice
// is preserved.
// ====================================================
//
// The original source code covered by the above license has been
// modified significantly by Google Inc.
// Copyright 2016 the V8 project authors. All rights reserved.
// Licensed under the BSD-3-Clause license (https://github.com/v8/v8/blob/13.6.233.17/LICENSE).

// Every access names the byte order of common hosts, so that a host of that
// order swaps no bytes and any other host still reads the same words.
const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

const BP: readonly [number, number] = [1.0, 1.5];
const DP_H: readonly [number, number] = [0.0, 5.84962487220764160156e-1]; // 0x3FE2B803, 0x40000000
const DP_L: readonly [number, number] = [0.0, 1.35003920212974897128e-8]; // 0x3E4CFDEB, 0x43CFD006
const ZERO: number = 0.0;
const ONE: number = 1.0;
const TWO: number = 2.0;
const TWO53: number = 9007199254740992.0; // 0x43400000, 0x00000000
const TWO_M54: number = 5.55111512312578270212e-17; // 0x3C900000, 0x00000000
const HUGE: number = 1.0e300;
const TINY: number = 1.0e-300;
// Poly coefs for (3/2)*(log(x)-2s-2/3*s**3)
const L1: number = 5.99999999999994648725e-1; // 0x3FE33333, 0x33333303
const L2: number = 4.28571428578550184252e-1; // 0x3FDB6DB6, 0xDB6FABFF
const L3: number = 3.33333329818377432918e-1; // 0x3FD55555, 0x518F264D
const L4: number = 2.72728123808534006489e-1; // 0x3FD17460, 0xA91D4101
const L5: number = 2.30660745775561754067e-1; // 0x3FCD864A, 0x93C9DB65
const L6: number = 2.06975017800338417784e-1; // 0x3FCA7E28, 0x4A454EEF
const P1: number = 1.66666666666666019037e-1; // 0x3FC55555, 0x5555553E
const P2: number = -2.77777777770155933842e-3; // 0xBF66C16C, 0x16BEBD93
const P3: number = 6.61375632143793436117e-5; // 0x3F11566A, 0xAF25DE2C
const P4: number = -1.6533902205465251539e-6; // 0xBEBBBD41, 0xC5D26BF1
const P5: number = 4.13813679705723846039e-8; // 0x3E663769, 0x72BEA4D0
const LG2: number = 6.93147180559945286227e-1; // 0x3FE62E42, 0xFEFA39EF
const LG2_H: number = 6.93147182464599609375e-1; // 0x3FE62E43, 0x00000000
const LG2_L: number = -1.90465429995776804525e-9; // 0xBE205C61, 0x0CA86C39
const OVT: number = 8.008566259537294e-17; // -(1024-log2(ovfl+.5ulp))
const CP: number = 9.61796693925975554329e-1; // 0x3FEEC709, 0xDC3A03FD =2/(3ln2)
const CP_H: number = 9.61796700954437255859e-1; // 0x3FEEC709, 0xE0000000 =(float)cp
const CP_L: number = -7.02846165095275826516e-9; // 0xBE3E2FE0, 0x145B01F5 =tail cp_h
const IVLN2: number = 1.442695040888963387e0; // 0x3FF71547, 0x652B82FE =1/ln2
const IVLN2_H: number = 1.44269502162933349609e0; // 0x3FF71547, 0x60000000 =24b 1/ln2
const IVLN2_L: number = 1.92596299112661746887e-8; // 0x3E54AE0B, 0xF85DDF44 =1/ln2 tail
const NEG_1075_HI: number = 0xc090cc00 | 0;

/**
 * Evaluate `x` raised to the power `y` identically on every IEEE 754 binary64
 * host.
 *
 * Ports V8 13.6.233.17 `v8::base::ieee754::legacy::pow` (fdlibm `e_pow.c`),
 * using only binary64 arithmetic, `Math.sqrt`, and 32-bit IEEE word access so
 * platforms whose C libraries differ in `std::pow` produce identical bits.
 * Preserves ECMAScript / fdlibm special cases 1-19, including `y == 2 -> x * x`
 * and `y == 0.5 -> Math.sqrt(x)` for `x >= +0`.
 *
 * @reference [V8](https://github.com/v8/v8): the power as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the power
 */
export function powBinary64(x: number, y: number): number {
  WORD_VIEW.setFloat64(0, x, true);
  const hx: number = WORD_VIEW.getInt32(4, true);
  const lx: number = WORD_VIEW.getUint32(0, true);

  WORD_VIEW.setFloat64(0, y, true);
  const hy: number = WORD_VIEW.getInt32(4, true);
  const ly: number = WORD_VIEW.getUint32(0, true);

  let ix: number = hx & 0x7fffffff;
  const iy: number = hy & 0x7fffffff;

  // y == zero: x**0 = 1
  if ((iy | ly) === 0) return ONE;

  // +-NaN return x + y
  if (
    ix > 0x7ff00000 ||
    (ix === 0x7ff00000 && lx !== 0) ||
    iy > 0x7ff00000 ||
    (iy === 0x7ff00000 && ly !== 0)
  ) {
    return x + y;
  }

  // Determine if y is an odd int when x < 0:
  // yisint = 0 -> non-integer, 1 -> odd int, 2 -> even int.
  let yisint: number = 0;
  if (hx < 0) {
    if (iy >= 0x43400000) {
      yisint = 2;
    } else if (iy >= 0x3ff00000) {
      const k: number = (iy >> 20) - 0x3ff;
      if (k > 20) {
        const j: number = ly >>> (52 - k);
        if (j << (52 - k) === (ly | 0)) yisint = 2 - (j & 1);
      } else if (ly === 0) {
        const j: number = iy >> (20 - k);
        if (j << (20 - k) === iy) yisint = 2 - (j & 1);
      }
    }
  }

  // Special values of y
  if (ly === 0) {
    if (iy === 0x7ff00000) {
      if (((ix - 0x3ff00000) | lx) === 0) return y - y;
      if (ix >= 0x3ff00000) return hy >= 0 ? y : ZERO;
      return hy < 0 ? -y : ZERO;
    }
    if (iy === 0x3ff00000) {
      return hy < 0 ? ONE / x : x;
    }
    if (hy === 0x40000000) return x * x;
    if (hy === 0x3fe00000) {
      if (hx >= 0) return Math.sqrt(x);
    }
  }

  let ax: number = Math.abs(x);
  // Special values of x
  if (lx === 0) {
    if (ix === 0x7ff00000 || ix === 0 || ix === 0x3ff00000) {
      let z: number = ax;
      if (hy < 0) z = ONE / z;
      if (hx < 0) {
        if (((ix - 0x3ff00000) | yisint) === 0) {
          z = Number.NaN;
        } else if (yisint === 1) {
          z = -z;
        }
      }
      return z;
    }
  }

  let n: number = (hx >> 31) + 1;

  // (x < 0)**(non-int) is NaN
  if ((n | yisint) === 0) return Number.NaN;

  // s (sign of result -ve**odd) = -1 else = 1
  const s: number = (n | (yisint - 1)) === 0 ? -ONE : ONE;

  let t1: number;
  let t2: number;
  let t: number;
  let u: number;
  let v: number;
  let w: number;
  let r: number;
  let p_h: number;
  let p_l: number;

  // |y| is huge
  if (iy > 0x41e00000) {
    if (iy > 0x43f00000) {
      if (ix <= 0x3fefffff) return hy < 0 ? HUGE * HUGE : TINY * TINY;
      if (ix >= 0x3ff00000) return hy > 0 ? HUGE * HUGE : TINY * TINY;
    }
    // over/underflow if x is not close to one
    if (ix < 0x3fefffff) return hy < 0 ? s * HUGE * HUGE : s * TINY * TINY;
    if (ix > 0x3ff00000) return hy > 0 ? s * HUGE * HUGE : s * TINY * TINY;
    // |1 - x| <= 2^-20: compute log(x) by x - x^2/2 + x^3/3 - x^4/4
    t = ax - ONE;
    w = t * t * (0.5 - t * (1 / 3 - t * 0.25));
    u = IVLN2_H * t;
    v = t * IVLN2_L - w * IVLN2;
    t1 = setLowWord(u + v, 0);
    t2 = v - (t1 - u);
  } else {
    n = 0;
    // Take care of subnormal number
    if (ix < 0x00100000) {
      ax *= TWO53;
      n -= 53;
      ix = getHighWord(ax);
    }
    n += (ix >> 20) - 0x3ff;
    const j0: number = ix & 0x000fffff;
    // Determine interval
    ix = j0 | 0x3ff00000;
    let k: number;
    if (j0 <= 0x3988e) {
      k = 0;
    } else if (j0 < 0xbb67a) {
      k = 1;
    } else {
      k = 0;
      n += 1;
      ix -= 0x00100000;
    }
    ax = setHighWord(ax, ix);

    // Compute ss = s_h + s_l = (x - 1)/(x + 1) or (x - 1.5)/(x + 1.5)
    u = ax - BP[k]!;
    v = ONE / (ax + BP[k]!);
    const ss: number = u * v;
    const s_h: number = setLowWord(ss, 0);
    // t_h = ax + bp[k] high
    let t_h: number = setHighWord(
      ZERO,
      ((ix >> 1) | 0x20000000) + 0x00080000 + (k << 18),
    );
    let t_l: number = ax - (t_h - BP[k]!);
    const s_l: number = v * (u - s_h * t_h - s_h * t_l);
    // Compute log(ax)
    let s2: number = ss * ss;
    r =
      s2 *
      s2 *
      (L1 + s2 * (L2 + s2 * (L3 + s2 * (L4 + s2 * (L5 + s2 * L6)))));
    r += s_l * (s_h + ss);
    s2 = s_h * s_h;
    t_h = setLowWord(3.0 + s2 + r, 0);
    t_l = r - (t_h - 3.0 - s2);
    // u + v = ss * (1 + ...)
    u = s_h * t_h;
    v = s_l * t_h + t_l * ss;
    // 2 / (3 * log2) * (ss + ...)
    p_h = setLowWord(u + v, 0);
    p_l = v - (p_h - u);
    const z_h: number = CP_H * p_h;
    const z_l: number = CP_L * p_h + p_l * CP + DP_L[k]!;
    // log2(ax) = (ss + ...) * 2 / (3 * log2) = n + dp_h + z_h + z_l
    t = n;
    t1 = setLowWord(z_h + z_l + DP_H[k]! + t, 0);
    t2 = z_l - (t1 - t - DP_H[k]! - z_h);
  }

  // Split up y into y1 + y2 and compute (y1 + y2) * (t1 + t2)
  const y1: number = setLowWord(y, 0);
  p_l = (y - y1) * t1 + y * t2;
  p_h = y1 * t1;
  let z: number = p_l + p_h;
  WORD_VIEW.setFloat64(0, z, true);
  let j: number = WORD_VIEW.getInt32(4, true);
  let i: number = WORD_VIEW.getInt32(0, true);
  if (j >= 0x40900000) {
    if (((j - 0x40900000) | i) !== 0) {
      return s * HUGE * HUGE;
    }
    if (p_l + OVT > z - p_h) return s * HUGE * HUGE;
  } else if ((j & 0x7fffffff) >= 0x4090cc00) {
    if (((j - NEG_1075_HI) | i) !== 0) {
      return s * TINY * TINY;
    }
    if (p_l <= z - p_h) return s * TINY * TINY;
  }

  // Compute 2**(p_h + p_l)
  i = j & 0x7fffffff;
  let k: number = (i >> 20) - 0x3ff;
  n = 0;
  if (i > 0x3fe00000) {
    n = (j + (0x00100000 >> (k + 1))) | 0;
    k = ((n & 0x7fffffff) >> 20) - 0x3ff;
    t = setHighWord(ZERO, n & ~(0x000fffff >> k));
    n = ((n & 0x000fffff) | 0x00100000) >> (20 - k);
    if (j < 0) n = -n;
    p_h -= t;
  }
  t = setLowWord(p_l + p_h, 0);
  u = t * LG2_H;
  v = (p_l - (t - p_h)) * LG2 + t * LG2_L;
  z = u + v;
  w = v - (z - u);
  t = z * z;
  t1 = z - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  r = (z * t1) / (t1 - TWO - (w + z * w));
  z = ONE - (r - z);
  const zh: number = getHighWord(z);
  j = (zh + (n << 20)) | 0;
  if (j >> 20 <= 0) {
    const exp: number = ((zh & 0x7ff00000) >> 20) + n;
    z =
      exp <= -54
        ? TINY * TINY
        : setHighWord(z, (zh & 0x800fffff) | ((exp + 54) << 20)) * TWO_M54;
  } else {
    z = setHighWord(z, (zh + (n << 20)) | 0);
  }
  return s * z;
}

function getHighWord(x: number): number {
  WORD_VIEW.setFloat64(0, x, true);
  return WORD_VIEW.getInt32(4, true);
}

function setHighWord(x: number, hi: number): number {
  WORD_VIEW.setFloat64(0, x, true);
  WORD_VIEW.setInt32(4, hi, true);
  return WORD_VIEW.getFloat64(0, true);
}

function setLowWord(x: number, lo: number): number {
  WORD_VIEW.setFloat64(0, x, true);
  WORD_VIEW.setUint32(0, lo, true);
  return WORD_VIEW.getFloat64(0, true);
}
