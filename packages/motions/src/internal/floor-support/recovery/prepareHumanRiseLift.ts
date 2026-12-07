import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareTravel } from "./prepare-human-rise-lift/prepareTravel";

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
