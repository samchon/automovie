import type { IPlainRange } from "./IPlainRange";

/**
 * Every product of a number of one range with one of the other.
 *
 * An infinite end only says that nothing bounds the range there, so its product with 0
 * is 0.
 */
export function multiplyRanges(a: IPlainRange, b: IPlainRange): IPlainRange {
  const product = (one: number, other: number): number => (one === 0 || other === 0
    ? 0
    : one * other);
  const first: number = product(a.least, b.least);
  const second: number = product(a.least, b.greatest);
  const third: number = product(a.greatest, b.least);
  const fourth: number = product(a.greatest, b.greatest);
  return {
    least: Math.min(first, second, third, fourth),
    greatest: Math.max(first, second, third, fourth),
  };
}
