import { cubicRate } from "./cubicRate";
import { cubicValue } from "./cubicValue";

/**
 * Write the same cubic with its begin moved to `u`, as a piece that is cut there
 * needs it for its second part. `out` may be `coefficients` itself.
 */
export function restartCubicPiece(
  out: Float64Array,
  outOffset: number,
  coefficients: Float64Array,
  offset: number,
  u: number,
): void {
  const value: number = cubicValue(coefficients, offset, u);
  const rate: number = cubicRate(coefficients, offset, u);
  const third: number = coefficients[offset + 3]!;
  const second: number = coefficients[offset + 2]! + 3 * third * u;
  out[outOffset] = value;
  out[outOffset + 1] = rate;
  out[outOffset + 2] = second;
  out[outOffset + 3] = third;
}
