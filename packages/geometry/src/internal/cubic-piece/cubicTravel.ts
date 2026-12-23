import { cubicTurns } from "./cubicTurns";
import { cubicValue } from "./cubicValue";

/**
 * The whole way that a cubic goes between `from` and `to`, forth and back: the sum of
 * the differences between its ends and the places where it turns back.
 */
export function cubicTravel(
  coefficients: Float64Array,
  offset: number,
  from: number,
  to: number,
): number {
  let before: number = cubicValue(coefficients, offset, from);
  let way: number = 0;
  for (const u of [...cubicTurns(coefficients, offset, from, to), to]) {
    const value: number = cubicValue(coefficients, offset, u);
    way += Math.abs(value - before);
    before = value;
  }
  return way;
}
