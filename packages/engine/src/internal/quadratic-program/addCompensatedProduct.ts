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
  if (Math.abs(product) > 2 ** 1020) {
    left *= 2 ** -4;
    base *= 2 ** -4;
    scale = 2 ** 4;
  }

  // Reciprocal transfers preserve the product while bounding both splitter inputs.
  if (Math.abs(left) > 2 ** 996) {
    left *= 2 ** -28;
    right *= 2 ** 28;
  } else if (Math.abs(right) > 2 ** 996) {
    right *= 2 ** -28;
    left *= 2 ** 28;
  }
  const splitLeft: number = (2 ** 27 + 1) * left;
  const splitRight: number = (2 ** 27 + 1) * right;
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
  const high: number = target[2 * index]!;
  const sum: number = high + product;
  const virtual: number = sum - high;
  const sumError: number = high - (sum - virtual) + (product - virtual);
  target[2 * index] = sum;
  target[2 * index + 1] += sumError + productError;
}
