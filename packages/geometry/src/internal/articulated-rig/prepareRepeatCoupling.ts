import { prepareInterpolateCoupling } from "./prepareInterpolateCoupling";

/**
 * Prepare piecewise-linear interpolation over one round of a leader that goes on without end.
 * Each round adds the way from the first ordinate to the last one.
 */
export function prepareRepeatCoupling(
  xs: readonly number[],
  ys: readonly number[],
): (x: number) => number {
  const read: (x: number) => number = prepareInterpolateCoupling(xs, ys);
  const low: number = xs[0]!;
  const period: number = xs.at(-1)! - low;
  const way: number = ys.at(-1)! - ys[0]!;
  return (x: number): number => {
    const laps: number = Math.floor((x - low) / period);
    return read(x - laps * period) + laps * way;
  };
}
