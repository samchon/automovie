import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetFromWrist } from "../arm-placement/prepareHumanArmTargetFromWrist";
import { prepareHumanHandTargetFrame } from "../hand-kinematics/prepareHumanHandTargetFrame";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * One hand's goal on a bar by its normal and the axis its thumb points along.
 */
export function prepareHangHand(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  normal: IAutoMovieVector3,
  forward: IAutoMovieVector3,
) => (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const goal: ReturnType<typeof prepareHumanArmTargetFromWrist> =
    prepareHumanArmTargetFromWrist(
      humanHandPrepareOffset(body, side, "grip", "relaxed")().point,
    );
  const pole: ReturnType<typeof AutoMovieMotionHumanBend.prepareArm> =
    AutoMovieMotionHumanBend.prepareArm(body, side, "hang");
  return (normal, forward) => {
    const frame: ReturnType<typeof prepareHumanHandTargetFrame> =
      prepareHumanHandTargetFrame(body, side, normal, {
        surface: "grip",
        shape: "relaxed",
        forward,
      });
    return (posture, point) =>
      goal(frame(posture).place(point), pole(posture));
  };
}
