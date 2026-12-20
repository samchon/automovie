import { powBinary64 } from "../../binary64/binary64Operations";
import { addCompensatedProduct } from "../addCompensatedProduct";

const SPLIT_FACTOR: number = powBinary64(2, 27) + 1;
const SAFE_OPERAND_BOUND: number = powBinary64(2, 500);

/**
 * Advance an iterate, carrying product error before storing binary64 state.
 *
 * @param values The iterate block, advanced in place.
 * @param direction The step direction of the block.
 * @param length The step length.
 * @param pair Scratch for the compensated sum and its error.
 */
export function advanceQuadraticInterior(
  values: Float64Array,
  direction: Float64Array,
  length: number,
  pair: Float64Array,
): void {
  const count: number = values.length;
  if (Math.abs(length) <= SAFE_OPERAND_BOUND) {
    const splitLeft: number = SPLIT_FACTOR * length;
    const leftHigh: number = splitLeft - (splitLeft - length);
    const leftLow: number = length - leftHigh;
    for (let at: number = 0; at < count; at++) {
      const right: number = direction[at]!;
      if (Math.abs(right) <= SAFE_OPERAND_BOUND) {
        const product: number = length * right;
        const splitRight: number = SPLIT_FACTOR * right;
        const rightHigh: number = splitRight - (splitRight - right);
        const rightLow: number = right - rightHigh;
        const productError: number =
          leftLow * rightLow -
          (product -
            leftHigh * rightHigh -
            leftLow * rightHigh -
            leftHigh * rightLow);
        const high: number = values[at]!;
        const sum: number = high + product;
        const virtual: number = sum - high;
        const sumError: number =
          high - (sum - virtual) + (product - virtual);
        values[at] = sum + (sumError + productError);
      } else {
        pair[0] = values[at]!;
        pair[1] = 0;
        addCompensatedProduct(pair, 0, length, right);
        values[at] = pair[0]! + pair[1]!;
      }
    }
    return;
  }
  for (let at: number = 0; at < count; at++) {
    pair[0] = values[at]!;
    pair[1] = 0;
    addCompensatedProduct(pair, 0, length, direction[at]!);
    values[at] = pair[0]! + pair[1]!;
  }
}
