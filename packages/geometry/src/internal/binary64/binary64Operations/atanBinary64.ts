// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 1097-1201, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `s_atan.c`.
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

/** Arc tangents of 1/2, 1, 3/2 and infinity, each in two parts. */
const WHOLE: readonly number[] = [
  4.63647609000806093515e-1, // 0x3FDDAC67, 0x0561BB4F
  7.85398163397448278999e-1, // 0x3FE921FB, 0x54442D18
  9.82793723247329054082e-1, // 0x3FEF730B, 0xD281F69B
  1.57079632679489655800, // 0x3FF921FB, 0x54442D18
];
const TAIL: readonly number[] = [
  2.26987774529616870924e-17, // 0x3C7A2B7F, 0x222F65E2
  3.06161699786838301793e-17, // 0x3C81A626, 0x33145C07
  1.39033110312309984516e-17, // 0x3C700788, 0x7AF0CBBD
  6.12323399573676603587e-17, // 0x3C91A626, 0x33145C07
];

/**
 * Evaluate the arc tangent of a number identically on every IEEE 754 binary64 host.
 *
 * ECMAScript leaves `Math.atan` to each host, and hosts differ in its last bit.
 * This ports V8 13.6.233.17 `atan` (fdlibm `s_atan.c`), using only binary64 arithmetic
 * and 32-bit IEEE word access. The error is below one unit in the last place.
 *
 * @reference [V8](https://github.com/v8/v8): the arc tangent as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the arc tangent
 * @returns The angle in radians, from minus to plus half of pi.
 */
export function atanBinary64(x: number): number {
  if (Number.isNaN(x)) return x;
  const size: number = Math.abs(x);
  const high: number = highWord(size);
  // Past 2^66 the angle is half of pi to the last bit, below 2^-27 the number itself.
  if (high >= 0x44100000)
    return x > 0 ? WHOLE[3]! + TAIL[3]! : -WHOLE[3]! - TAIL[3]!;
  if (high < 0x3e400000) return x;
  // The angle past the nearest of those whose tangents are 1/2, 1, 3/2 and infinity.
  let near: number = -1;
  let t: number = x;
  if (high >= 0x3fdc0000) {
    if (high < 0x3fe60000) {
      near = 0;
      t = (2 * size - 1) / (2 + size);
    } else if (high < 0x3ff30000) {
      near = 1;
      t = (size - 1) / (size + 1);
    } else if (high < 0x40038000) {
      near = 2;
      t = (size - 1.5) / (1 + 1.5 * size);
    } else {
      near = 3;
      t = -1 / size;
    }
  }
  const z: number = t * t;
  const w: number = z * z;
  const odd: number = z *
    (A0 +
    w * (A2 +
    w * (A4 +
    w * (A6 +
    w * (A8 +
    w * A10)))));
  const even: number = w * (A1 + w * (A3 + w * (A5 + w * (A7 + w * A9))));
  if (near < 0) return t - t * (odd + even);
  const angle: number = WHOLE[near]! - (t * (odd + even) - TAIL[near]! - t);
  return x < 0 ? -angle : angle;
}
const A0: number = 3.33333333333329318027e-1; // 0x3FD55555, 0x5555550D
const A1: number = -1.99999999998764832476e-1; // 0xBFC99999, 0x9998EBC4
const A2: number = 1.42857142725034663711e-1; // 0x3FC24924, 0x920083FF
const A3: number = -1.11111104054623557880e-1; // 0xBFBC71C6, 0xFE231671
const A4: number = 9.09088713343650656196e-2; // 0x3FB745CD, 0xC54C206E
const A5: number = -7.69187620504482999495e-2; // 0xBFB3B0F2, 0xAF749A6D
const A6: number = 6.66107313738753120669e-2; // 0x3FB10D66, 0xA0D03D51
const A7: number = -5.83357013379057348645e-2; // 0xBFADDE2D, 0x52DEFD9A
const A8: number = 4.97687799461593236017e-2; // 0x3FA97B4B, 0x24760DEB
const A9: number = -3.65315727442169155270e-2; // 0xBFA2B444, 0x2C6A6C2F

const A10: number = 1.62858201153657823623e-2; // 0x3F90AD3A, 0xE322DA11
