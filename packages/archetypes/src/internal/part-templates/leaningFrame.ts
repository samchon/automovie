import { scaled } from "../authored-measures/scaled";
import type { IStandingBodies } from "./IStandingBodies";

/**
 * Turn a thing that stands along `+Y` so that it leans toward a bearing.
 *
 * @param bearing Degrees round the upright from `+Z` toward `+X`.
 * @param lean Degrees from upright; 90 lays it level, 180 hangs it down.
 * @returns The lean about `+X` followed by the turn about `+Y`.
 */
export function leaningFrame(
  bearing: IStandingBodies.Measure,
  lean: IStandingBodies.Measure,
): IStandingBodies.Turn {
  const half = (
    name: "sin" | "cos",
    angle: IStandingBodies.Measure,
  ): IStandingBodies.Measure => ({ function: name, of: scaled(0.5, angle) });
  const times = (
    left: IStandingBodies.Measure,
    right: IStandingBodies.Measure,
  ): IStandingBodies.Measure => ({ operator: "*", left, right });
  return [
    times(half("cos", bearing), half("sin", lean)),
    times(half("sin", bearing), half("cos", lean)),
    scaled(-1, times(half("sin", bearing), half("sin", lean))),
    times(half("cos", bearing), half("cos", lean)),
  ];
}
