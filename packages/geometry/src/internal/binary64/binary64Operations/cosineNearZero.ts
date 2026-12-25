// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 272-336, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `k_cos.c`.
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

const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/**
 * Evaluate the cosine of an angle of at most a quarter of pi by its polynomial of
 * degree 14, whose error is below 2^-58.
 *
 * @reference [V8](https://github.com/v8/v8): the cosine near zero as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the cosine near zero
 * @param tail What the angle lacks of its exact value.
 */
export function cosineNearZero(x: number, tail: number): number {
  const high: number = highWord(x) & 0x7fffffff;
  // Below 2^-27 the square is lost beside one.
  if (high < 0x3e400000) return 1;
  const z: number = x * x;
  const r: number = z *
    (C1 +
    z * (C2 +
    z * (C3 +
    z * (C4 +
    z * (C5 +
    z * C6)))));
  if (high < 0x3fd33333) return 1 - (0.5 * z - (z * r - x * tail));
  // A quarter of the angle with its last 32 bits cut off, taken from both terms,
  // leaves two subtractions without rounding.
  let quarter: number = 0.28125;
  if (high <= 0x3fe90000) {
    WORD_VIEW.setInt32(4, high - 0x00200000, true);
    WORD_VIEW.setInt32(0, 0, true);
    quarter = WORD_VIEW.getFloat64(0, true);
  }
  return 1 - quarter - (0.5 * z - quarter - (z * r - x * tail));
}
const C1: number = 4.16666666666666019037e-2; // 0x3FA55555, 0x5555554C
const C2: number = -1.38888888888741095749e-3; // 0xBF56C16C, 0x16C15177
const C3: number = 2.48015872894767294178e-5; // 0x3EFA01A0, 0x19CB1590
const C4: number = -2.75573143513906633035e-7; // 0xBE927E4F, 0x809C52AD
const C5: number = 2.08757232129817482790e-9; // 0x3E21EE9E, 0xBDB4B1C4

const C6: number = -1.13596475577881948265e-11; // 0xBDA8FAE9, 0xBE8838D4
