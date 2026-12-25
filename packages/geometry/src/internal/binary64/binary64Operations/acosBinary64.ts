// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 839-921, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `e_acos.c`.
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
 * Evaluate the arc cosine of a number identically on every IEEE 754 binary64 host.
 *
 * ECMAScript leaves `Math.acos` to each host, and hosts differ in its last bit.
 * This ports V8 13.6.233.17 `acos` (fdlibm `e_acos.c`), using only binary64 arithmetic,
 * the exactly rounded square root and 32-bit IEEE word access. The error is below one
 * unit in the last place.
 *
 * @reference [V8](https://github.com/v8/v8): the arc cosine as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the arc cosine
 * @returns The angle in radians, from zero to pi, or NaN beyond one.
 */
export function acosBinary64(x: number): number {
  const size: number = Math.abs(x);
  if (!(size <= 1)) return NaN;
  if (size === 1) return x > 0 ? 0 : PI + 2 * HALF_PI_TAIL;
  const high: number = highWord(size);
  if (high < 0x3fe00000) {
    if (high <= 0x3c600000) return HALF_PI + HALF_PI_TAIL;
    return HALF_PI - (x - (HALF_PI_TAIL - x * arcSineExcess(x * x)));
  }
  // Past a half, the angle to the nearer end is twice the arc sine of a smaller number.
  const z: number = (1 - size) * 0.5;
  const s: number = Math.sqrt(z);
  const r: number = arcSineExcess(z);
  if (x < 0) return PI - 2 * (s + (r * s - HALF_PI_TAIL));
  const f: number = highHalf(s);
  const c: number = (z - f * f) / (s + f);
  return 2 * (f + (r * s + c));
}
const PI: number = 3.14159265358979311600; // 0x400921FB, 0x54442D18
const HALF_PI: number = 1.57079632679489655800; // 0x3FF921FB, 0x54442D18

const HALF_PI_TAIL: number = 6.12323399573676603587e-17; // 0x3C91A626, 0x33145C07
