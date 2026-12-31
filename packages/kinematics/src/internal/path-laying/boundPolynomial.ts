import type { Bounds } from "../path-playing/Bounds";

/**
 * Greatest sizes of a polynomial and of its derivatives on an interval, and a number that it does
 * not go below.
 *
 * The polynomial is written about the middle of the interval, where each power is at most that of
 * one half. So the sizes come near to the true ones as the interval shrinks. Every derivative is
 * one over the share of the interval, which keeps them of the size of the value on any clock.
 *
 * @param coefficients From the lowest order up, in the parameter of `from` and `to`.
 */
export function boundPolynomial(
  coefficients: readonly number[],
  from: number,
  to: number,
): { readonly sizes: Bounds; readonly least: number } {
  const width: number = to - from;
  const middle: number = from + width / 2;
  const terms: number[] = [...coefficients];
  for (let low: number = 0; low < terms.length - 1; ++low)
    for (let power: number = terms.length - 2; power >= low; --power)
      terms[power]! += middle * terms[power + 1]!;
  let scale: number = 1;
  for (let power: number = 0; power < terms.length; ++power) {
    terms[power]! *= scale;
    scale *= width;
  }
  const size = (order: number): number => {
    let sum: number = 0;
    for (let power: number = order; power < terms.length; ++power) {
      let factor: number = Math.abs(terms[power]!);
      for (let k: number = 0; k < order; ++k) factor *= power - k;
      for (let k: number = order; k < power; ++k) factor /= 2;
      sum += factor;
    }
    return sum;
  };
  const sizes: Bounds = [size(0), size(1), size(2), size(3), size(4)];
  const value: number = terms[0] ?? 0;
  return { sizes, least: value - (sizes[0] - Math.abs(value)) };
}
