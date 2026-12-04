import type { IAutoMovieHumanShoulderLine, IAutoMovieHumanShoulderOutline, IAutoMovieHumanTrunkNeckSeat, IAutoMovieHumanTrunkSolve } from "@automovie/interface";
import { AutoMovieHumanTrunkSolve } from "../../../generation/AutoMovieHumanTrunkSolve";

export function create(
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
      AutoMovieHumanTrunkSolve.quintic(low, high, shoulder.y, neck.y, y),
  };
}
