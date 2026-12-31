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
): IStandingBodies.ITurns {
  return {
    turns: [
      { axis: "y", degrees: bearing },
      { axis: "x", degrees: lean },
    ],
  };
}
