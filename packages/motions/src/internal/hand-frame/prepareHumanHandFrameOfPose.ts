import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/**
 * Bind a hand surface to poses on the body's canonical rig.
 *
 * Each read resolves the required bones and their ancestors.
 */
function prepareOfPose(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape = "relaxed",
): (pose: IAutoMoviePose) => IAutoMovieMotionHumanHand.IFrame {
  const frame: ReturnType<typeof HumanHand.prepareFrameRead> =
    HumanHand.prepareFrameRead(body, side, surface, shape);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    frame.requiredBones(),
  );
  return (pose: IAutoMoviePose): IAutoMovieMotionHumanHand.IFrame =>
    frame.read(posed(pose));
}

export { prepareOfPose as prepareHumanHandFrameOfPose };
