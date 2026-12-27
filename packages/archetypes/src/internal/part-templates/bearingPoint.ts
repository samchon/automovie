import type { IStandingBodies } from "./IStandingBodies";

/**
 * The point at a distance from the upright axis along a bearing.
 *
 * @param bearing Degrees round the upright from `+Z` toward `+X`.
 * @param distance Metres from the axis.
 * @param height Metres over the origin.
 */
export function bearingPoint(
  bearing: IStandingBodies.Measure,
  distance: IStandingBodies.Measure,
  height: IStandingBodies.Measure,
): IStandingBodies.Point {
  return [
    {
      operator: "*",
      left: distance,
      right: { function: "sin", of: bearing },
    },
    height,
    {
      operator: "*",
      left: distance,
      right: { function: "cos", of: bearing },
    },
  ];
}
