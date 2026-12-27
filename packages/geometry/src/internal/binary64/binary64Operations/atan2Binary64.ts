// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 1202-1319, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `e_atan2.c`.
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

import { atanBinary64 } from "./atanBinary64";
import { highWord } from "./highWord";

const PI: number = Math.PI; // 0x400921FB, 0x54442D18
/**
 * Evaluate the angle of a direction identically on every IEEE 754 binary64 host, with
 * the special cases of `Math.atan2`.
 *
 * It ports V8 13.6.233.17 `atan2` (fdlibm `e_atan2.c`) over {@link atanBinary64}. The
 * quotient is rounded before its arc tangent, so the error is below two units in the last
 * place and not below one.
 *
 * @reference [V8](https://github.com/v8/v8): the arc tangent of two numbers as it
 * adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the arc tangent of two numbers
 * @returns The angle in radians from the positive `x` toward the positive `y`, from
 *   minus to plus pi.
 */
export function atan2Binary64(y: number, x: number): number {
  if (x === 1) return atanBinary64(y);
  const behind: boolean = x < 0 || Object.is(x, -0);
  const below: boolean = y < 0 || Object.is(y, -0);
  let angle: number;
  if (y === 0) angle = behind ? PI : Math.sign(x) * 0;
  else if (x === 0 && Math.abs(y) > 0) angle = PI / 2;
  else if (Math.abs(x) === Infinity && Math.abs(y) > 0)
    angle =
      Math.abs(y) === Infinity ? (behind ? 3 * (PI / 4) : PI / 4) : behind ? PI : 0;
  else if (Math.abs(y) === Infinity && Math.abs(x) > 0) angle = PI / 2;
  else if (Math.abs(x) > 0 && Math.abs(y) > 0) {
    // The quotient of two sizes this far apart could overflow or vanish.
    const apart: number = (highWord(Math.abs(y)) - highWord(Math.abs(x))) >> 20;
    // A direction this steep is square to `x`, before it or behind it.
    if (apart > 60) angle = PI / 2 + 0.5 * PI_TAIL;
    else {
      angle = behind && apart < -60 ? 0 : atanBinary64(Math.abs(y / x));
      if (behind) angle = PI - (angle - PI_TAIL);
    }
  } else return x + y;
  return below ? -angle : angle;
}

const PI_TAIL: number = 1.2246467991473532e-16; // 0x3CA1A626, 0x33145C07
