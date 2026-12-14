import { powBinary64 } from "../binary64/binary64Operations";

const PRODUCT_SCALE_BOUND: number = powBinary64(2, 1020);
const PRODUCT_SCALE_DOWN: number = powBinary64(2, -4);
const PRODUCT_SCALE_UP: number = powBinary64(2, 4);
const SPLIT_OVERFLOW_BOUND: number = powBinary64(2, 996);
const SPLIT_TRANSFER_DOWN: number = powBinary64(2, -28);
const SPLIT_TRANSFER_UP: number = powBinary64(2, 28);
const SPLIT_FACTOR: number = powBinary64(2, 27) + 1;

/**
 * Add a product to an interleaved twofold accumulator.
 *
 * High lies at `2 * index`, low at `2 * index + 1`; the caller initializes
 * both. TwoProduct and TwoSum keep the rounding errors, after Ogita, Rump and
 * Oishi (2005), algorithms 3.1, 3.3 and 5.3:
 * https://www.tuhh.de/ti3/paper/rump/OgRuOi05.pdf. Large products are scaled to
 * keep the splitter finite. Underflow keeps the paper's absolute-error limit.
 */
export function addCompensatedProduct(
  target: Float64Array,
  index: number,
  a: number,
  b: number,
): void {
  const product: number = a * b;
  let left: number = a;
  let right: number = b;
  let base: number = product;
  let scale: number = 1;

  // Keep the high-part product below overflow even when the final product is finite.
  if (Math.abs(product) > PRODUCT_SCALE_BOUND) {
    left *= PRODUCT_SCALE_DOWN;
    base *= PRODUCT_SCALE_DOWN;
    scale = PRODUCT_SCALE_UP;
  }

  // Reciprocal transfers preserve the product while bounding both splitter inputs.
  if (Math.abs(left) > SPLIT_OVERFLOW_BOUND) {
    left *= SPLIT_TRANSFER_DOWN;
    right *= SPLIT_TRANSFER_UP;
  } else if (Math.abs(right) > SPLIT_OVERFLOW_BOUND) {
    right *= SPLIT_TRANSFER_DOWN;
    left *= SPLIT_TRANSFER_UP;
  }
  const splitLeft: number = SPLIT_FACTOR * left;
  const splitRight: number = SPLIT_FACTOR * right;
  const leftHigh: number = splitLeft - (splitLeft - left);
  const rightHigh: number = splitRight - (splitRight - right);
  const leftLow: number = left - leftHigh;
  const rightLow: number = right - rightHigh;
  const productError: number =
    (leftLow * rightLow -
      (base -
        leftHigh * rightHigh -
        leftLow * rightHigh -
        leftHigh * rightLow)) *
    scale;
  const slot: number = 2 * index;
  const high: number = target[slot]!;
  const sum: number = high + product;
  const virtual: number = sum - high;
  const sumError: number = high - (sum - virtual) + (product - virtual);
  target[slot] = sum;
  target[slot + 1] += sumError + productError;
}
