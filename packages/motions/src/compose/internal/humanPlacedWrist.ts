import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";

/*
 * Where the wrist stands when a hand surface lies on a place.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter place: The point, the direction the surface faces and where the
 * fingers point.
 * Parameter surface: The hand surface; the palm when absent.
 * Parameter shape: The hand's shape; flat when absent.
 * Returns: The wrist's point, world metres.
 */
export function humanPlacedWrist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  place: IAutoMovieMotionHumanPlaced.IWristPlace,
  surface: IAutoMovieMotionHumanHand.Surface = "palm",
  shape: IAutoMovieMotionHumanHand.Shape = "flat",
): IAutoMovieVector3 {
  return HumanHand.reach(
    body,
    side,
    surface,
    {
      point: place.point,
      normal: place.facing,
      forward: place.forward,
    },
    shape,
  ).point;
}
