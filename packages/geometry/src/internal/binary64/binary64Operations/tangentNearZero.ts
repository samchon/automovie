// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 700-835, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `k_tan.c`.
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

import { highHalf } from "./highHalf";
import { highWord } from "./highWord";

/**
 * Evaluate the tangent of an angle of at most a quarter of pi by its polynomial of
 * degree 27, whose error is below 2^-59.2 of the angle.
 *
 * @reference [V8](https://github.com/v8/v8): the tangent near zero as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the tangent near zero
 * @param tail What the angle lacks of its exact value.
 * @param square Whether to give the tangent of the angle a quarter turn on, which is
 *   the negative inverse.
 */
export function tangentNearZero(
  x: number,
  tail: number,
  square: boolean,
): number {
  const word: number = highWord(x);
  const high: number = word & 0x7fffffff;
  // Below 2^-28 the cube is lost beside the angle.
  if (high < 0x3e300000) return square ? inverse(x + tail, x, tail) : x;
  // Near a quarter of pi the polynomial takes what is left to it.
  const near: boolean = high >= 0x3fe59428;
  if (near) {
    x =
      QUARTER_PI - (word < 0 ? -x : x) + (QUARTER_PI_TAIL -
      (word < 0 ? -tail : tail));
    tail = 0;
  }
  const z: number = x * x;
  const w: number = z * z;
  const odd: number = T1 + w * (T3 + w * (T5 + w * (T7 + w * (T9 + w * T11))));
  const even: number = z *
    (T2 +
    w * (T4 +
    w * (T6 +
    w * (T8 +
    w * (T10 +
    w * T12)))));
  const s: number = z * x;
  const r: number = tail + z * (s * (odd + even) + tail) + T0 * s;
  const sum: number = x + r;
  if (near) {
    const whole: number = square ? -1 : 1;
    const value: number = whole - 2 * (x - (sum * sum / (sum + whole) - r));
    return word < 0 ? -value : value;
  }
  return square ? inverse(sum, x, r) : sum;
}
const T0: number = 3.33333333333334091986e-1; // 0x3FD55555, 0x55555563
const T1: number = 1.33333333333201242699e-1; // 0x3FC11111, 0x1110FE7A
const T2: number = 5.39682539762260521377e-2; // 0x3FABA1BA, 0x1BB341FE
const T3: number = 2.18694882948595424599e-2; // 0x3F9664F4, 0x8406D637
const T4: number = 8.86323982359930005737e-3; // 0x3F8226E3, 0xE96E8493
const T5: number = 3.59207910759131235356e-3; // 0x3F6D6D22, 0xC9560328
const T6: number = 1.45620945432529025516e-3; // 0x3F57DBC8, 0xFEE08315
const T7: number = 5.88041240820264096874e-4; // 0x3F4344D8, 0xF2F26501
const T8: number = 2.46463134818469906812e-4; // 0x3F3026F7, 0x1A8D1068
const T9: number = 7.81794442939557092300e-5; // 0x3F147E88, 0xA03792A6
const T10: number = 7.14072491382608190305e-5; // 0x3F12B80F, 0x32F0A7E9
const T11: number = -1.85586374855275456654e-5; // 0xBEF375CB, 0xDB605373
const T12: number = 2.59073051863633712884e-5; // 0x3EFB2A70, 0x74BF7AD4
const QUARTER_PI: number = 7.85398163397448278999e-1; // 0x3FE921FB, 0x54442D18

const QUARTER_PI_TAIL: number = 3.06161699786838301793e-17; // 0x3C81A626, 0x33145C07

/** The negative inverse of `x + rest`, whose rounded sum is `sum`. */
function inverse(sum: number, x: number, rest: number): number {
  const z: number = highHalf(sum);
  const v: number = rest - (z - x);
  const a: number = -1 / sum;
  const t: number = highHalf(a);
  return t + a * (1 + t * z + t * v);
}
