import type { IPreparedAxis } from "./IPreparedAxis";

/**
 * One axis' polynomial and its derivatives.
 */
export function prepareAxis(c: readonly number[]): IPreparedAxis {
  const c0: number = c[0]!;
  const c1: number = c[1]!;
  const c2: number = c[2]!;
  const c3: number = c[3]!;
  const twice: number = 2 * c2;
  const six: number = 6 * c3;
  return {
    value: (u: number): number => c0 + u * (c1 + u * (c2 + u * c3)),
    first: (u: number): number => c1 + u * (twice + 3 * u * c3),
    second: (u: number): number => twice + six * u,
  };
}
