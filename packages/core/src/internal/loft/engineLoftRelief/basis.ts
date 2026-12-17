import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * Read the uniform cubic B-spline span holding a parameter.
 *
 * Point-only samples omit the slope row. Collapsed poles still need it
 * to check for a displacement with zero value and a nonzero derivative.
 */
export function basis(x: number, count: number): [number, number[], number[]];
export function basis(
  x: number,
  count: number,
  derivatives: boolean,
  phaseWeights?: Map<number, number[]>,
): [number, number[], number[] | null];
export function basis(
  x: number,
  count: number,
  derivatives: boolean = true,
  phaseWeights?: Map<number, number[]>,
): [number, number[], number[] | null] {
  const i: number = Math.min(count - 4, Math.max(0, Math.floor(x)));
  const f: number = x - i;
  // Only the fractional coordinate determines the cubic weights. Keep
  // negative zero out of the map because Map merges the two zero signs.
  const reusable: Map<number, number[]> | undefined =
    !derivatives && !Object.is(f, -0) ? phaseWeights : undefined;
  const prior: number[] | undefined = reusable?.get(f);
  if (prior !== undefined) return [i, prior, null];
  const cube: number = powBinary64(f, 3);
  const weights: number[] = [
    powBinary64(1 - f, 3) / 6,
    (3 * cube - 6 * f ** 2 + 4) / 6,
    (-3 * cube + 3 * f ** 2 + 3 * f + 1) / 6,
    cube / 6,
  ];
  reusable?.set(f, weights);
  return [
    i,
    weights,
    derivatives
      ? [
          -((1 - f) ** 2) / 2,
          (3 * f ** 2 - 4 * f) / 2,
          (-3 * f ** 2 + 2 * f + 1) / 2,
          f ** 2 / 2,
        ]
      : null,
  ];
}
