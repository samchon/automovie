import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanRiseFoot } from "../prepareHumanRiseFoot";

/**
 * How far a foot's ankle travels with the heel's raise, degrees.
 */
export function prepareTravel(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  flat: IAutoMovieMotionHumanFoot.IPlacement,
): (degrees: number) => IAutoMovieVector3 {
  const foot: (degrees: number) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareHumanRiseFoot(body, side, flat);
  return (degrees: number): IAutoMovieVector3 =>
    AutoMovieCoreVector3.subtract(foot(degrees).ankle, flat.ankle);
}
