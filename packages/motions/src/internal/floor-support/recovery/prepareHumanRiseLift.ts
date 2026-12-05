import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanRiseFoot } from "./prepareHumanRiseFoot";

/**
 * How far the root moves with the ankles of a rise: the mean of both ankles'
 * travel.
 * Parameter body: The body.
 * Parameter stance: Both feet as they stand flat.
 * Returns: The reader of the travel, world metres, from the heels' raise,
 * degrees.
 */
export function prepareHumanRiseLift(
  body: IAutoMovieMotionHumanBody,
  stance: IAutoMovieMotionHumanRise.Stance,
): (degrees: number) => IAutoMovieVector3 {
  const left: (degrees: number) => IAutoMovieVector3 = prepareTravel(
    body,
    "left",
    stance.left,
  );
  const right: (degrees: number) => IAutoMovieVector3 = prepareTravel(
    body,
    "right",
    stance.right,
  );
  return (degrees: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(left(degrees), right(degrees)),
      0.5,
    );
}

/**
 * How far a foot's ankle travels with the heel's raise, degrees.
 */
function prepareTravel(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  flat: IAutoMovieMotionHumanFoot.IPlacement,
): (degrees: number) => IAutoMovieVector3 {
  const foot: (degrees: number) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareHumanRiseFoot(body, side, flat);
  return (degrees: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.subtract(foot(degrees).ankle, flat.ankle);
}
