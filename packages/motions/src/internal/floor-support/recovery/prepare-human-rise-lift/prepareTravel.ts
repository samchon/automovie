import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    AutoMovieEngineVector3.subtract(foot(degrees).ankle, flat.ankle);
}
