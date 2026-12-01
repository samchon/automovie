import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanRiseFoot } from "./humanRiseFoot";

/*
 * How far the root moves with the ankles of a rise: the mean of both ankles'
 * travel.
 * Parameter body: The body.
 * Parameter stance: Both feet as they stand flat.
 * Parameter degrees: The heels' raise, degrees.
 * Returns: The travel, world metres.
 */
export function humanRiseLift(
  body: IAutoMovieMotionHumanBody,
  stance: IAutoMovieMotionHumanRise.Stance,
  degrees: number,
): IAutoMovieVector3 {
  function travel(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      humanRiseFoot(body, side, stance[side], degrees).ankle,
      stance[side].ankle,
    );
  }
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(travel("left"), travel("right")),
    0.5,
  );
}
