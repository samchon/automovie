// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 963-1056, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `e_asin.c`.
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

import { arcSineExcess } from "./arcSineExcess";
import { highHalf } from "./highHalf";
import { highWord } from "./highWord";

/**
 * Evaluate the arc sine of a number identically on every IEEE 754 binary64 host.
 *
 * ECMAScript leaves `Math.asin` to each host, and hosts differ in its last bit.
 * This ports V8 13.6.233.17 `asin` (fdlibm `e_asin.c`), using only binary64 arithmetic,
 * the exactly rounded square root and 32-bit IEEE word access. The error is below one
 * unit in the last place.
 *
 * @reference [V8](https://github.com/v8/v8): the arc sine as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the arc sine
 * @returns The angle in radians, from minus to plus half of pi, or NaN beyond one.
 */
export function asinBinary64(x: number): number {
  const size: number = Math.abs(x);
  if (!(size <= 1)) return NaN;
  if (size === 1) return x * HALF_PI + x * HALF_PI_TAIL;
  const high: number = highWord(size);
  // Below 2^-27 the cube is lost beside the number.
  if (high < 0x3e400000) return x;
  if (high < 0x3fe00000) return x + x * arcSineExcess(x * x);
  // Past a half, the angle is half of pi less twice the arc sine of a smaller number.
  const z: number = (1 - size) * 0.5;
  const s: number = Math.sqrt(z);
  const r: number = arcSineExcess(z);
  let angle: number;
  if (high >= 0x3fef3333) angle = HALF_PI - (2 * (s + s * r) - HALF_PI_TAIL);
  else {
    const f: number = highHalf(s);
    const c: number = (z - f * f) / (s + f);
    angle =
      QUARTER_PI - (2 * s * r -
      (HALF_PI_TAIL -
      2 * c) -
      (QUARTER_PI -
      2 * f));
  }
  return x > 0 ? angle : -angle;
}
const HALF_PI: number = 1.57079632679489655800; // 0x3FF921FB, 0x54442D18
const HALF_PI_TAIL: number = 6.12323399573676603587e-17; // 0x3C91A626, 0x33145C07

const QUARTER_PI: number = 7.85398163397448278999e-1; // 0x3FE921FB, 0x54442D18
