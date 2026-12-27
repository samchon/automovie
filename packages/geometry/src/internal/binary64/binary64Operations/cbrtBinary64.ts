import { powerOfTwo } from "./powerOfTwo";

const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));
const MIN_NORMAL: number = powerOfTwo(-1022);
const TWO_54: number = powerOfTwo(54);

/**
 * Deterministic signed IEEE 754 binary64 cube root independent of host
 * `Math.cbrt`.
 *
 * Preserves `-0`, `+0`, `±Infinity`, and `NaN`, handles subnormals by exact
 * `2^54` / `2^-18` exponent scaling, reduces normal values to `[1, 8)`, and
 * converges to full binary64 precision via four cubic-order Halley iterations.
 *
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): binary64 exponent reduction and rational cube-root iteration
 */
export function cbrtBinary64(x: number): number {
  if (x === 0) return x;
  const negative: boolean = x < 0;
  let ax: number = negative ? -x : x;
  let subShift: number = 0;
  if (ax < MIN_NORMAL) {
    ax *= TWO_54;
    subShift = 18;
  }
  WORD_VIEW.setFloat64(0, ax, true);
  const hi: number = WORD_VIEW.getUint32(4, true);
  // The reserved exponent has no mantissa to normalize.
  if (((hi >>> 20) & 0x7ff) === 0x7ff) return x;
  const exponent: number = ((hi >>> 20) & 0x7ff) - 1023;
  WORD_VIEW.setUint32(4, (hi & 0x000fffff) | 0x3ff00000, true);
  const mantissa: number = WORD_VIEW.getFloat64(0, true);

  const q: number = Math.floor(exponent / 3);
  const r: number = exponent - 3 * q;
  const u: number = r === 0 ? mantissa : r === 1 ? mantissa * 2 : mantissa * 4;

  let y: number = 0.8 + 0.16 * u;
  for (let i: number = 0; i < 4; ++i) {
    const y3: number = y * y * y;
    y = (y * (y3 + 2 * u)) / (2 * y3 + u);
  }
  const result: number = y * powerOfTwo(q - subShift);
  return negative ? -result : result;
}
