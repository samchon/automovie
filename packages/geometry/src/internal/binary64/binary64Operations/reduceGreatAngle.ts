// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 119-131, 254-271 and 338-644, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `e_rem_pio2.c` and `k_rem_pio2.c`.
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

/** Two over pi in pieces of 24 bits, 1584 bits in all. */
const TWO_OVER_PI: readonly number[] = [
  0xa2f983, 0x6e4e44, 0x1529fc, 0x2757d1, 0xf534dd, 0xc0db62, 0x95993c,
  0x439041, 0xfe5163, 0xabdebb, 0xc561b7, 0x246e3a, 0x424dd2, 0xe00649,
  0x2eea09, 0xd1921c, 0xfe1deb, 0x1cb129, 0xa73ee8, 0x8235f5, 0x2ebb44,
  0x84e99c, 0x7026b4, 0x5f7e41, 0x3991d6, 0x398353, 0x39f49c, 0x845f8b,
  0xbdf928, 0x3b1ff8, 0x97ffde, 0x05980f, 0xef2f11, 0x8b5a0a, 0x6d1f6d,
  0x367ecf, 0x27cb09, 0xb74f46, 0x3f669e, 0x5fea2d, 0x7527ba, 0xc7ebe5,
  0xf17b3d, 0x0739f7, 0x8a5292, 0xea6bfb, 0x5fb11f, 0x8d5d08, 0x560330,
  0x46fc7b, 0x6babf0, 0xcfbc20, 0x9af436, 0x1da9e3, 0x91615e, 0xe61b08,
  0x659985, 0x5f14a0, 0x68408d, 0xffd880, 0x4d7327, 0x310606, 0x1556ca,
  0x73a8c9, 0x60e27b, 0xc08c6b,
];

/** Half of pi in pieces of 24 bits. */
const HALF_PI: readonly number[] = [
  1.57079625129699707031, // 0x3FF921FB, 0x40000000
  7.54978941586159635335e-8, // 0x3E74442D, 0x00000000
  5.39030252995776476554e-15, // 0x3CF84698, 0x80000000
  3.28200341580791294123e-22, // 0x3B78CC51, 0x60000000
  1.27065575308067607349e-29, // 0x39F01B83, 0x80000000
  1.22933308981111328932e-36, // 0x387A2520, 0x40000000
  2.73370053816464559624e-44, // 0x36E38222, 0x80000000
  2.16741683877804819444e-51, // 0x3569F31D, 0x00000000
];

/**
 * Take the nearest multiple of half of pi out of any finite angle, by the method
 * of Payne and Hanek.
 *
 * It multiplies the angle by the pieces of two over pi that decide the last bits
 * of the product, and takes more of them where those cancel.
 *
 * @reference [V8](https://github.com/v8/v8): the reduction of a great angle by quarter
 * turns as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the reduction of a great angle
 * by quarter turns
 * @param x Angle in radians, positive and finite.
 * @param out Receives the remainder and what rounding took from it.
 * @returns The multiple modulo eight.
 */
export function reduceGreatAngle(x: number, out: Float64Array): number {
  // The angle in up to three pieces of 24 bits, the first scaled to 2^23.
  const start: number = (highWord(x) >> 20) - 1046;
  const pieces: number[] = [];
  let rest: number = x * powerOfTwo(-start);
  for (let i: number = 0; i < 2; ++i) {
    pieces.push(Math.trunc(rest));
    rest = (rest - pieces[i]!) * TWO24;
  }
  pieces.push(rest);
  while (pieces.at(-1) === 0) pieces.pop();

  const last: number = pieces.length - 1;
  const skip: number = Math.max(0, Math.trunc((start - 3) / 24));
  let scale: number = start - 24 * (skip + 1);
  const product: number[] = [];
  const whole: number[] = [];
  let used: number = FIRST;
  let z: number;
  let multiple: number;
  /** Not zero where the remainder is counted down from the next multiple. */
  let above: number;
  for (let from: number = 0; ; ) {
    for (let i: number = from; i <= used; ++i) {
      let sum: number = 0;
      for (let j: number = 0; j <= last; ++j)
        sum += pieces[j]! * (TWO_OVER_PI[skip + i -
        j] ??
        0);
      product[i] = sum;
    }
    z = product[used]!;
    for (let i: number = 0, j: number = used; j > 0; ++i, --j) {
      const carried: number = Math.trunc(TWO_M24 * z);
      whole[i] = Math.trunc(z - TWO24 * carried);
      z = product[j - 1]! + carried;
    }

    // The multiple, less its eights, and whether the rest is more than a half.
    z *= powerOfTwo(scale);
    z -= 8 * Math.floor(z * 0.125);
    multiple = Math.trunc(z);
    z -= multiple;
    above = 0;
    if (scale > 0) {
      const top: number = whole[used - 1]! >> (24 - scale);
      multiple += top;
      whole[used - 1]! -= top << (24 - scale);
      above = whole[used - 1]! >> (23 - scale);
    } else if (scale === 0) above = whole[used - 1]! >> 23;
    else if (z >= 0.5) above = 2;
    if (above > 0) {
      ++multiple;
      let carry: boolean = false;
      for (let i: number = 0; i < used; ++i) {
        const piece: number = whole[i]!;
        if (carry) whole[i] = 0xffffff - piece;
        else if (piece !== 0) {
          carry = true;
          whole[i] = 0x1000000 - piece;
        }
      }
      if (scale === 1) whole[used - 1]! &= 0x7fffff;
      else if (scale === 2) whole[used - 1]! &= 0x3fffff;
      if (above === 2) {
        z = 1 - z;
        if (carry) z -= powerOfTwo(scale);
      }
    }
    if (z !== 0 || whole.slice(FIRST, used).some((piece) => piece !== 0)) break;
    // Everything read so far cancelled, so more pieces decide the remainder.
    let more: number = 1;
    while (more <= FIRST && whole[FIRST - more] === 0) ++more;
    from = used + 1;
    used += more;
  }

  if (z === 0) {
    --used;
    scale -= 24;
    while (whole[used] === 0) {
      --used;
      scale -= 24;
    }
  } else {
    z *= powerOfTwo(-scale);
    if (z >= TWO24) {
      const carried: number = Math.trunc(TWO_M24 * z);
      whole[used] = z - TWO24 * carried;
      ++used;
      scale += 24;
      whole[used] = carried;
    } else whole[used] = z;
  }

  let weight: number = powerOfTwo(scale);
  for (let i: number = used; i >= 0; --i) {
    product[i] = weight * whole[i]!;
    weight *= TWO_M24;
  }
  const terms: number[] = [];
  for (let i: number = used; i >= 0; --i) {
    let sum: number = 0;
    for (let k: number = 0; k <= FIRST && k <= used - i; ++k)
      sum += HALF_PI[k]! * product[i +
      k]!;
    terms[used - i] = sum;
  }
  let sum: number = 0;
  for (let i: number = used; i >= 0; --i) sum += terms[i]!;
  let tail: number = terms[0]! - sum;
  for (let i: number = 1; i <= used; ++i) tail += terms[i]!;
  out[0] = above === 0 ? sum : -sum;
  out[1] = above === 0 ? tail : -tail;
  return multiple & 7;
}
const TWO24: number = 16777216;

const TWO_M24: number = 5.9604644775390625e-8;

/** Pieces of two over pi that a remainder with its tail starts from. */
const FIRST: number = 4;
