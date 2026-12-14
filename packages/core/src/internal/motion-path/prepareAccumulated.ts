import type { AccumulateAxis } from "./AccumulateAxis";

/** Prepare the query-independent terms of one axis' polynomial product. */
export function prepareAccumulated(c: readonly number[]): AccumulateAxis {
  const origin: number = c[0]!;
  const linear: number = c[1]!;
  const quadratic: number = c[2]!;
  const cubic: number = c[3]!;
  const fixed: number[][] = [];
  for (let i: number = 1; i < 4; ++i)
    fixed.push([c[i]! * linear, c[i]! * 2 * quadratic, c[i]! * 3 * cubic]);
  return (p: number, coefficients: number[]): void => {
    const offset: number = origin - p;
    coefficients[0]! += offset * linear;
    coefficients[1]! += offset * 2 * quadratic;
    coefficients[2]! += offset * 3 * cubic;
    for (let i: number = 0; i < fixed.length; ++i)
      for (let j: number = 0; j < fixed[i]!.length; ++j)
        coefficients[i + j + 1]! += fixed[i]![j]!;
  };
}
