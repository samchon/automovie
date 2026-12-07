import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { HumanWorldFrameKey } from "../../hand-frame/HumanWorldFrameKey";
import { prepareFrameRead } from "./prepareFrameRead";

/**
 * Where a hand surface is on a displayed pose: its world frame from the
 * resolved bones, for audits that report a missed or range-limited contact
 * (the distance to the target and the angle between normals).
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surface: The surface.
 * Parameter form: The hand shape the pose holds; it matters only for a digit's
 * tip or pad.
 * Returns: The reader of the world frame at the pose's resolved bones.
 */
export function prepareFrame(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  form: IAutoMovieMotionHumanHand.Shape = "relaxed",
): (
  bones: readonly (
    | Pick<IAutoMovieResolvedBone, HumanWorldFrameKey>
    | undefined
  )[],
) => IAutoMovieMotionHumanHand.IFrame {
  return prepareFrameRead(body, side, surface, form).read;
}
