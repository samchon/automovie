import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReach as humanHandPrepareReach } from "../hand-placement/human-hand/prepareReach";

/**
 * Where the wrist stands when a hand surface lies on a place.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surface: The hand surface; the palm when absent.
 * Parameter shape: The hand's shape; flat when absent.
 * Returns: The reader of the wrist's point, world metres, from the point, the
 * direction the surface faces and where the fingers point.
 */
export function prepareHumanPlacedWrist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface = "palm",
  shape: IAutoMovieMotionHumanHand.Shape = "flat",
): (place: IAutoMovieMotionHumanPlaced.IWristPlace) => IAutoMovieVector3 {
  const reach: ReturnType<typeof humanHandPrepareReach> =
    humanHandPrepareReach(body, side, surface, shape);
  return (place: IAutoMovieMotionHumanPlaced.IWristPlace): IAutoMovieVector3 =>
    reach({
      point: place.point,
      normal: place.facing,
      forward: place.forward,
    }).point;
}
