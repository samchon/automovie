import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMoviePose,
} from "@automovie/interface";

import { readPoseBones } from "../body/readPoseBones";
import { prepareFrameRead } from "../../hand-placement/human-hand/prepareFrameRead";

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
  const frame: ReturnType<typeof prepareFrameRead> =
    prepareFrameRead(body, side, surface, shape);
  const posed: ReturnType<typeof readPoseBones> = readPoseBones(
    body,
    frame.requiredBones(),
  );
  return (pose: IAutoMoviePose): IAutoMovieMotionHumanHand.IFrame =>
    frame.read(posed(pose));
}

export { prepareOfPose as prepareHumanHandFrameOfPose };
