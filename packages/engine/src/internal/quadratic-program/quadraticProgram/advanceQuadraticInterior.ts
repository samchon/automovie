import { addCompensatedProduct } from "../addCompensatedProduct";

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
  for (let at: number = 0; at < values.length; at++) {
    pair[0] = values[at]!;
    pair[1] = 0;
    addCompensatedProduct(pair, 0, length, direction[at]!);
    values[at] = pair[0]! + pair[1]!;
  }
}
