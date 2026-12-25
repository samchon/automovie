// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 112-271, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `e_rem_pio2.c`.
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
import { reduceGreatAngle } from "./reduceGreatAngle";

/**
 * Take the nearest multiple of half of pi out of an angle.
 *
 * @reference [V8](https://github.com/v8/v8): the reduction of an angle by quarter turns
 * as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the reduction of an angle by
 * quarter turns
 * @param x Angle in radians, finite.
 * @param out Receives the remainder, at most about a quarter of pi, and what
 *   rounding took from it.
 * @returns The multiple modulo four.
 */
export function reduceAngle(x: number, out: Float64Array): number {
  const angle: number = Math.abs(x);
  const high: number = highWord(angle);
  if (high <= 0x3fe921fb) {
    out[0] = x;
    out[1] = 0;
    return 0;
  }
  let multiple: number;
  if (high <= 0x413921fb) {
    multiple = Math.trunc(angle * TWO_OVER_PI + 0.5);
    let r: number = angle - multiple * FIRST;
    let w: number = multiple * FIRST_TAIL;
    out[0] = r - w;
    // Where more than 16 bits cancel, the next piece of half of pi takes part.
    const exponent: number = high >> 20;
    if (exponent - ((highWord(out[0]!) >> 20) & 0x7ff) > 16) {
      let t: number = r;
      w = multiple * SECOND;
      r = t - w;
      w = multiple * SECOND_TAIL - (t - r - w);
      out[0] = r - w;
      if (exponent - ((highWord(out[0]!) >> 20) & 0x7ff) > 49) {
        t = r;
        w = multiple * THIRD;
        r = t - w;
        w = multiple * THIRD_TAIL - (t - r - w);
        out[0] = r - w;
      }
    }
    out[1] = r - out[0]! - w;
  } else multiple = reduceGreatAngle(angle, out);
  if (x > 0) return multiple & 3;
  out[0] = -out[0]!;
  out[1] = -out[1]!;
  return -multiple & 3;
}
const TWO_OVER_PI: number = 6.36619772367581382433e-1; // 0x3FE45F30, 0x6DC9C883
/** Half of pi in three pieces of 33 bits, each with all that follows it. */
const FIRST: number = 1.57079632673412561417; // 0x3FF921FB, 0x54400000
const FIRST_TAIL: number = 6.07710050650619224932e-11; // 0x3DD0B461, 0x1A626331
const SECOND: number = 6.07710050630396597660e-11; // 0x3DD0B461, 0x1A600000
const SECOND_TAIL: number = 2.02226624879595063154e-21; // 0x3BA3198A, 0x2E037073
const THIRD: number = 2.02226624871116645580e-21; // 0x3BA3198A, 0x2E000000

const THIRD_TAIL: number = 8.47842766036889956997e-32; // 0x397B839A, 0x252049C1
