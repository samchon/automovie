// Adapted from V8 13.6.233.17 `src/base/ieee754.cc` lines 1588-1717, which is
// adapted from fdlibm (http://www.netlib.org/fdlibm) `e_log.c`.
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
import { withHighWord } from "./withHighWord";

/**
 * Evaluate the natural logarithm of a number identically on every IEEE 754 binary64
 * host.
 *
 * ECMAScript leaves `Math.log` to each host, and hosts differ in its last bit.
 * This ports V8 13.6.233.17 `log` (fdlibm `e_log.c`), using only binary64 arithmetic
 * and 32-bit IEEE word access. The error is below one unit in the last place.
 *
 * @reference [V8](https://github.com/v8/v8): the logarithm as it adapts it
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the logarithm
 * @returns The logarithm, -Infinity at zero and NaN below it.
 */
export function logBinary64(x: number): number {
  if (x === 0) return -Infinity;
  if (!(x > 0)) return NaN;
  if (x === Infinity) return x;
  let power: number = 0;
  let high: number = highWord(x);
  if (high < 0x00100000) {
    power = -54;
    x *= TWO_54;
    high = highWord(x);
  }
  power += (high >> 20) - 1023;
  high &= 0x000fffff;
  // The number is a power of two times one from half of the root of two to that root.
  const above: number = (high + 0x95f64) & 0x100000;
  power += above >> 20;
  const f: number = withHighWord(x, high | (above ^ 0x3ff00000)) - 1;
  if ((0x000fffff & (2 + high)) < 3) {
    if (f === 0) return power * LN2 + power * LN2_TAIL;
    const rest: number = f * f * (0.5 - 0.3333333333333333 * f);
    return power === 0 ? f - rest : power * LN2 - (rest - power * LN2_TAIL - f);
  }
  const s: number = f / (2 + f);
  const z: number = s * s;
  const w: number = z * z;
  const r: number = z * (L1 +
    w * (L3 +
    w * (L5 +
    w * L7))) +
    w * (L2 +
    w * (L4 +
    w * L6));
  // Where the rest is great, half its square is taken out of it apart.
  if (((high - 0x6147a) | (0x6b851 - high)) > 0) {
    const half: number = 0.5 * f * f;
    return power === 0
      ? f - (half - s * (half + r))
      : power * LN2 - (half - (s * (half + r) + power * LN2_TAIL) - f);
  }
  return power === 0
    ? f - s * (f - r)
    : power * LN2 - (s * (f - r) - power * LN2_TAIL - f);
}
const LN2: number = 6.93147180369123816490e-1; // 0x3FE62E42, 0xFEE00000
const LN2_TAIL: number = 1.90821492927058770002e-10; // 0x3DEA39EF, 0x35793C76
const TWO_54: number = 18014398509481984; // 0x43500000, 0x00000000
const L1: number = 6.666666666666735130e-1; // 0x3FE55555, 0x55555593
const L2: number = 3.999999999940941908e-1; // 0x3FD99999, 0x9997FA04
const L3: number = 2.857142874366239149e-1; // 0x3FD24924, 0x94229359
const L4: number = 2.222219843214978396e-1; // 0x3FCC71C5, 0x1D8E78AF
const L5: number = 1.818357216161805012e-1; // 0x3FC74664, 0x96CB03DE
const L6: number = 1.531383769920937332e-1; // 0x3FC39A09, 0xD078C69F

const L7: number = 1.479819860511658591e-1; // 0x3FC2F112, 0xDF3E5244
