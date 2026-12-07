import type {
  IAutoMovieHumanShoulderLine,
  IAutoMovieHumanShoulderOutline,
  IAutoMovieHumanTrunkNeckSeat,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import { humanTrunkSolveQuintic } from "../../trunk/trunk-solve/humanTrunkSolveQuintic";

/**
 * The line.
 *
 * @param shoulder The shoulder point on the outline.
 * @param neck The neck's bottom ring's lateral jet.
 * @returns The outline from the shoulder point's height to the ring's.
 */
export function humanShoulderLineCreate(
  shoulder: IAutoMovieHumanShoulderLine.IPoint,
  neck: IAutoMovieHumanTrunkNeckSeat.ILateral,
): IAutoMovieHumanShoulderOutline {
  // The slope the line leaves the shoulder point with, so that its mean is
  // the chord's while its bend starts from zero there.
  const chord: number = (neck.z - shoulder.z) / (neck.y - shoulder.y);
  const low: IAutoMovieHumanTrunkSolve.IJet = {
    value: shoulder.z,
    slope: (3 * chord - neck.slope) / 2,
    curvature: 0,
  };
  const high: IAutoMovieHumanTrunkSolve.IJet = {
    value: neck.z,
    slope: neck.slope,
    curvature: neck.curvature,
  };

  return {
    from: shoulder.y,
    to: neck.y,
    at: (y: number): IAutoMovieHumanTrunkSolve.IJet =>
      humanTrunkSolveQuintic(low, high, shoulder.y, neck.y, y),
  };
}
