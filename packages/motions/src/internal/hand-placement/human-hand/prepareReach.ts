import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { prepareHumanHandAlignment } from "../../hand-kinematics/prepareHumanHandAlignment";
import { preparePlaceHumanHandSurface } from "../preparePlaceHumanHandSurface";
import { prepareOffset as humanHandPrepareOffset } from "./prepareOffset";

/**
 * The wrist goal that lays a hand surface's frame on a world frame: its point
 * on the target point, its normal along the target normal and its forward
 * toward the target forward. A grasp passes the handle's frame turned so the
 * palm faces into the object and the forward runs along the wrapped axis.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surface: The surface.
 * Parameter form: The hand shape.
 * Returns: The reader of the wrist point and the rotation at the world frame.
 */
export function prepareReach(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  form: IAutoMovieMotionHumanHand.Shape = "relaxed",
): (
  target: IAutoMovieMotionHumanHand.IFrame,
) => IAutoMovieMotionHumanHand.IWrist {
  const local: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side,
    surface,
    form,
  )();
  const align: ReturnType<typeof prepareHumanHandAlignment> =
    prepareHumanHandAlignment(local);
  const place: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(local.point);
  return (
    target: IAutoMovieMotionHumanHand.IFrame,
  ): IAutoMovieMotionHumanHand.IWrist => place(target.point, align(target));
}
