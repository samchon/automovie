import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlaceHumanHandSurface } from "../preparePlaceHumanHandSurface";
import { prepareOffset as humanHandPrepareOffset } from "./prepareOffset";

/**
 * The wrist goal that puts a hand surface on a world point with the hand
 * turned by a given rotation.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surface: The surface brought to the point.
 * Parameter form: The hand shape.
 * Returns: The reader of the wrist point and the rotation at the world point,
 * metres, and the hand's world rotation from its rest.
 */
export function preparePlace(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  form: IAutoMovieMotionHumanHand.Shape = "relaxed",
): (
  at: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
) => IAutoMovieMotionHumanHand.IWrist {
  return preparePlaceHumanHandSurface(
    humanHandPrepareOffset(body, side, surface, form)().point,
  );
}
