import type { IStandingBodies } from "./IStandingBodies";

/**
 * Lay the axis of a hinge level and square to a bearing.
 *
 * A positive turn takes what reaches out along the bearing down, and what stands upright out
 * along the bearing.
 *
 * @param bearing Degrees round the upright from `+Z` toward `+X`.
 */
export function droopingAxis(
  bearing: IStandingBodies.Measure,
): IStandingBodies.ITurns {
  return {
    turns: [
      { axis: "y", degrees: bearing },
      { axis: "z", degrees: -90 },
    ],
  };
}
