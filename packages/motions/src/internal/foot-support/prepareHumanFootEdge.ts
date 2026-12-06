import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";

/**
 * A forefoot edge in the foot's rest frame from the ankle: the ball's sole
 * point carried across the foot by half its breadth across the metatarsal
 * heads (`IAutoMovieBodyMeasure.footBreadth`), toward its +X border or its -X
 * one. A foot rolled past the ankle's range bears on that edge, so a contact
 * window declares it as the point held
 * (`IAutoMovieMotionHumanContactWindow.socket`) and the foot pivots about
 * it.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Returns: The reader of the edge, metres in the foot's rest frame from the
 * ankle, from the border, +1 for the +X border, -1 for the -X one, and how far
 * the edge lies from the sole's midline, metres; half the foot's breadth when
 * absent.
 */
export function prepareHumanFootEdge(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (border: number, half?: number) => IAutoMovieVector3 {
  // The edge runs along the forefoot from the ball to the toe; a foot
  // rolled about its long axis bears on whichever of its two ends lies
  // lower in the foot's frame, the other standing no lower.
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")(0);
  const toe: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "toe")(0);
  const low: IAutoMovieVector3 = toe.y < ball.y ? toe : ball;
  const breadth: number = body.measure.footBreadth / 2;
  return (border: number, half: number = breadth): IAutoMovieVector3 => ({
    ...low,
    x: low.x + Math.sign(border) * half,
  });
}
