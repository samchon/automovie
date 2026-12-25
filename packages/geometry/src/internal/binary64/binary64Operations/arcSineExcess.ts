// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 868-877, which is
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

/**
 * Evaluate `asin(x) / x - 1` from the square of `x`, at most a quarter, by a quotient
 * of polynomials whose error is below 2^-58.75 of the square.
 *
 * @reference [V8](https://github.com/v8/v8): the rational part of the arc sine as it
 * adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the rational part of the arc
 * sine
 */
export function arcSineExcess(z: number): number {
  const p: number = z *
    (P0 +
    z * (P1 +
    z * (P2 +
    z * (P3 +
    z * (P4 +
    z * P5)))));
  return p / (1 + z * (Q1 + z * (Q2 + z * (Q3 + z * Q4))));
}
const P0: number = 1.66666666666666657415e-1; // 0x3FC55555, 0x55555555
const P1: number = -3.25565818622400915405e-1; // 0xBFD4D612, 0x03EB6F7D
const P2: number = 2.01212532134862925881e-1; // 0x3FC9C155, 0x0E884455
const P3: number = -4.00555345006794114027e-2; // 0xBFA48228, 0xB5688F3B
const P4: number = 7.91534994289814532176e-4; // 0x3F49EFE0, 0x7501B288
const P5: number = 3.47933107596021167570e-5; // 0x3F023DE1, 0x0DFDF709
const Q1: number = -2.40339491173441421878; // 0xC0033A27, 0x1C8A2D4B
const Q2: number = 2.02094576023350569471; // 0x40002AE5, 0x9C598AC8
const Q3: number = -6.88283971605453293030e-1; // 0xBFE6066C, 0x1B8D0159

const Q4: number = 7.70381505559019352791e-2; // 0x3FB3B8C5, 0xB12E9282
