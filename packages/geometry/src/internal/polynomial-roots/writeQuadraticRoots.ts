import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { scaleByPowerOfTwo } from "../binary64/scaleByPowerOfTwo";
import { shewchukTwoProduct } from "../binary64/shewchuk/shewchukTwoProduct";

// Each exponent read overwrites the whole word before inspecting its bits.
const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/**
 * Write real roots in cancellation-free order, larger absolute value first.
 * Set t = 2^k u and divide by a power of two near |c|. Then the leading and
 * constant coefficients have comparable magnitude, even for subnormal inputs.
 * The roots in u are converted back only after division.
 */
export function writeQuadraticRoots(
  a: number, b: number, c: number, out: Float64Array,
): 0 | 1 | 2 {
  if (a === 0) {
    if (b === 0) return 0;
    out[0] = -c / b;
    return 1;
  }
  if (c === 0) {
    out[0] = -b / a;
    if (b === 0) return 1;
    out[1] = c / -b;
    return 2;
  }
  const ea: number = exponent(a);
  const ec: number = exponent(c);
  const k: number = Math.floor((ec - ea) / 2);
  const eb: number = b === 0 ? -Infinity : exponent(b) + k - ec;
  // With |a'| < 2 and |c'| < 2, |4a'c'| < 16. Beyond this binade both
  // the correction to b'^2 and the correction to q are below half an ulp.
  if (eb >= 30) {
    out[0] = -b / a;
    out[1] = -c / b;
    return 2;
  }
  const sa: number = scaleByPowerOfTwo(a, 2 * k - ec);
  const sc: number = scaleByPowerOfTwo(c, -ec);
  const sb: number = eb < -1075 ? 0 : scaleByPowerOfTwo(b, k - ec);
  const bb: number = sb * sb;
  const ac: number = 4 * sa * sc;
  let disc: number = bb - ac;
  if (Math.abs(disc) <= 16 * Number.EPSILON * (bb + Math.abs(ac))) {
    const sign = binary64SumProductsSign([[sb, sb], [-4, sa, sc]]);
    if (sign === undefined || sign < 0) return 0;
    if (sign === 0) {
      out[0] = scaleByPowerOfTwo(-sb / (2 * sa), k);
      return 1;
    }
    const product = new Float64Array(2);
    shewchukTwoProduct(sb, sb, product);
    const low: number = product[0]!;
    const high: number = product[1]!;
    shewchukTwoProduct(4 * sa, sc, product);
    disc = high - product[1]! + (low - product[0]!);
  } else if (disc < 0) return 0;
  const q: number = -(sb + (b >= 0 ? 1 : -1) * Math.sqrt(disc)) / 2;
  out[0] = scaleByPowerOfTwo(q / sa, k);
  out[1] = scaleByPowerOfTwo(sc / q, k);
  return 2;
}

/** Floor of the binary logarithm of an absolute, nonzero finite value. */
function exponent(value: number): number {
  WORD_VIEW.setFloat64(0, value, false);
  const biased: number = (WORD_VIEW.getUint32(0, false) >>> 20) & 0x7ff;
  if (biased !== 0) return biased - 1023;
  WORD_VIEW.setFloat64(0, value * powerOfTwo(52), false);
  return ((WORD_VIEW.getUint32(0, false) >>> 20) & 0x7ff) - 1023 - 52;
}
