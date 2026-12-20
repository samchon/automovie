import { evaluatePchipPowers } from "./evaluatePchipPowers";

/**
 * Evaluate every component's value, first or second derivative. Interior
 * knots choose the right interval; queries beyond the support extrapolate the
 * closest polynomial.
 */
export function readPchipFieldAt(
  x: readonly number[],
  coefficients: readonly (readonly (readonly number[])[])[],
  value: number,
  order: 0 | 1 | 2,
): number[] {
  let i: number = 0;
  while (i < x.length - 2 && value >= x[i + 1]!) i++;
  const offset: number = value - x[i]!;
  return coefficients[i]!.map((c: readonly number[]): number =>
    evaluatePchipPowers(c, offset, order),
  );
}
