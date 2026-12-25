// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 646-698, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `k_sin.c`.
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

/**
 * Evaluate the sine of an angle of at most a quarter of pi by its polynomial of
 * degree 13, whose error is below 2^-58 of the angle.
 *
 * @reference [V8](https://github.com/v8/v8): the sine near zero as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the sine near zero
 * @param tail What the angle lacks of its exact value.
 */
export function sineNearZero(x: number, tail: number): number {
  // Below 2^-27 the cube is lost beside the angle.
  if ((highWord(x) & 0x7fffffff) < 0x3e400000) return x;
  const z: number = x * x;
  const v: number = z * x;
  const r: number = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
  return tail === 0
    ? x + v * (S1 + z * r)
    : x - ((z * (0.5 * tail - v * r) - tail) - v * S1);
}
const S1: number = -1.66666666666666324348e-1; // 0xBFC55555, 0x55555549
const S2: number = 8.33333333332248946124e-3; // 0x3F811111, 0x1110F8A6
const S3: number = -1.98412698298579493134e-4; // 0xBF2A01A0, 0x19C161D5
const S4: number = 2.75573137070700676789e-6; // 0x3EC71DE3, 0x57B1FE7D
const S5: number = -2.50507602534068634195e-8; // 0xBE5AE5E6, 0x8A2B9CEB

const S6: number = 1.58969099521155010221e-10; // 0x3DE5D93A, 0x5ACFD57C
