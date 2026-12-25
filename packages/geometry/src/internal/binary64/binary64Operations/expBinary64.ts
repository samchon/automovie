// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 1385-1539, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `e_exp.c`.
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

import { highWord } from "./highWord";
import { powerOfTwo } from "./powerOfTwo";

/**
 * Evaluate the exponential of a number identically on every IEEE 754 binary64 host.
 *
 * ECMAScript leaves `Math.exp` to each host, and hosts differ in its last bit.
 * This ports V8 13.6.233.17 `exp` (fdlibm `e_exp.c`), using only binary64 arithmetic
 * and 32-bit IEEE word access. The error is below one unit in the last place.
 *
 * @reference [V8](https://github.com/v8/v8): the exponential as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the exponential
 */
export function expBinary64(x: number): number {
  if (Number.isNaN(x)) return x;
  if (x > OVERFLOW) return Infinity;
  if (x < UNDERFLOW) return 0;
  // The reduction below would leave the last bit of this one value wrong.
  if (x === 1) return Math.E;
  const high: number = highWord(x) & 0x7fffffff;
  if (high < 0x3e300000) return 1 + x;

  // x = k ln 2 + (over - under), at most half of ln 2 from zero.
  let k: number = 0;
  let over: number = x;
  let under: number = 0;
  if (high > 0x3fd62e42) {
    const side: number = x < 0 ? -1 : 1;
    k = high < 0x3ff0a2b2 ? side : Math.trunc(ONE_OVER_LN2 * x + 0.5 * side);
    over = x - k * LN2_HIGH;
    under = k * LN2_LOW;
  }
  const r: number = over - under;
  const t: number = r * r;
  const c: number = r - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k === 0) return 1 - ((r * c) / (c - 2) - r);
  const y: number = 1 - (under - (r * c) / (2 - c) - over);
  // Powers of two are exact. A result below the normal numbers rounds once, at the last.
  if (k === 1024) return y * 2 * powerOfTwo(1023);
  return k >= -1021
    ? y * powerOfTwo(k)
    : y * powerOfTwo(k + 1000) * powerOfTwo(-1000);
}
const OVERFLOW: number = 7.09782712893383973096e2; // 0x40862E42, 0xFEFA39EF
const UNDERFLOW: number = -7.45133219101941108420e2; // 0xC0874910, 0xD52D3051
const LN2_HIGH: number = 6.93147180369123816490e-1; // 0x3FE62E42, 0xFEE00000
const LN2_LOW: number = 1.90821492927058770002e-10; // 0x3DEA39EF, 0x35793C76
const ONE_OVER_LN2: number = 1.44269504088896338700; // 0x3FF71547, 0x652B82FE
const P1: number = 1.66666666666666019037e-1; // 0x3FC55555, 0x5555553E
const P2: number = -2.77777777770155933842e-3; // 0xBF66C16C, 0x16BEBD93
const P3: number = 6.61375632143793436117e-5; // 0x3F11566A, 0xAF25DE2C
const P4: number = -1.65339022054652515390e-6; // 0xBEBBBD41, 0xC5D26BF1

const P5: number = 4.13813679705723846039e-8; // 0x3E663769, 0x72BEA4D0
