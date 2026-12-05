import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
  AutoMovieHumanSide,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import { jugglePoint } from "./jugglePoint";

/**
 * Where a hand holds its ball at the start: the ball's centre in world
 * metres. The first ball rests in the right hand, the second in the left and
 * a third on top of the first.
 * Parameter body: The juggler's body.
 * Parameter root: The juggler's root on the floor, world metres.
 * Parameter yaw: The juggler's heading, degrees.
 * Parameter index: The ball's place in `balls`, from 0.
 * Parameter radius: The ball's radius, metres.
 * Returns: The ball's centre.
 */
export function juggleStart(
  body: IAutoMovieMotionHumanBody,
  root: IAutoMovieVector3,
  yaw: number,
  index: number,
  radius: number,
): IAutoMovieVector3 {
  const side: AutoMovieHumanSide = index % 2 === 0 ? "right" : "left";
  return AutoMovieEngineVector3.add(
    jugglePoint(body, { ...root, y: 0 }, yaw, side, 0),
    {
      x: 0,
      y: radius * (1 + 2 * Math.floor(index / 2)),
      z: 0,
    },
  );
}
