import { AutoMovieGeometryInterpolationOperations as Interpolation } from "@automovie/geometry";

import type { IBodySolution } from "./IBodySolution";
import { locateBodyNode } from "./locateBodyNode";

/**
 * Read the change of every body and its rate at a time, or at the left limit of it.
 *
 * @param changes One array to fill for each body.
 * @param rates The same for the rates.
 */
export function readBodySolution({ times, changes: values, rates: slopes }: Pick<IBodySolution, "times" | "changes" | "rates">,
  time: number, left: boolean, changes: readonly Float64Array[], rates: readonly Float64Array[]): void {
  const width: number = changes.reduce((sum, { length }) => sum + length, 0);
  const { at, inside } = times.length ? locateBodyNode(times, time, left) : { at: 0, inside: false };
  const seconds: number = inside ? times[at + 1]! - times[at]! : 1;
  const u: number = inside ? (time - times[at]!) / seconds : 0;
  const [a, b, c, d] = Interpolation.cubicHermiteBasis(u, 0), [e, f, g, h] = Interpolation.cubicHermiteBasis(u, 1);
  /** Outside of the nodes the change is constant. */
  const moving: number = inside || times[at] === time ? 1 : 0;
  let from: number = at * width;
  for (const [k, change] of changes.entries()) {
    const rate: Float64Array = rates[k]!;
    for (let i: number = 0; i < change.length; ++i, ++from) {
      const value: number = values[from] ?? 0, slope: number = slopes[from] ?? 0;
      if (!inside) {
        change[i] = value;
        rate[i] = moving * slope;
        continue;
      }
      const next: number = values[from + width]!, after: number = slopes[from + width]!;
      change[i] = a * value + b * seconds * slope + c * next + d * seconds * after;
      rate[i] = (e * value + g * next) / seconds + f * slope + h * after;
    }
  }
}
