import type { IPlainRange } from "./IPlainRange";

/** Every product of a number of one range with one of the other. */
export function multiplyRanges(a: IPlainRange, b: IPlainRange): IPlainRange {
  const first: number = a.least * b.least;
  const second: number = a.least * b.greatest;
  const third: number = a.greatest * b.least;
  const fourth: number = a.greatest * b.greatest;
  return {
    least: Math.min(first, second, third, fourth),
    greatest: Math.max(first, second, third, fourth),
  };
}
