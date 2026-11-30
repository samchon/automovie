import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandTarget } from "../../posture/internal/HumanHandTarget";
import { AutoMovieMotionHumanArmTarget } from "../internal/AutoMovieMotionHumanArmTarget";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";

/*
 * A hand's goal on a bar it grips from in front, such as a ladder's rung or
 * rail: the grip socket on the bar's line, the thumb along the bar, and the
 * elbow kept on its anatomical side by a pole the trunk carries through the
 * reach. Each goal is an ordinary bounded two-bone fit.
 * Parameter body: The climber's measured skeleton and grip geometry.
 * Parameter normal: The bar's outward world normal, toward the climber.
 * Parameter along: The bar's world axis; level and square to the normal when
 * absent.
 * Returns: A hand's limb goal at a grip point.
 */
export function hangHands(
  body: IAutoMovieMotionHumanBody,
  normal: IAutoMovieVector3,
  along: IAutoMovieVector3 = AutoMovieEngineVector3.cross({ x: 0, y: 1, z: 0 }, normal),
): (
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  // The grip socket points toward the thumb along the grasped cylinder.
  const frames: Record<
    AutoMovieHumanSide,
    ReturnType<typeof HumanHandTarget.prepareFrame>
  > = {
    left: HumanHandTarget.prepareFrame(body, "left", normal, {
      surface: "grip",
      shape: "relaxed",
      forward: along,
    }),
    right: HumanHandTarget.prepareFrame(body, "right", normal, {
      surface: "grip",
      shape: "relaxed",
      forward: AutoMovieEngineVector3.scale(along, -1),
    }),
  };
  const contacts: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: HumanHand.offset(body, "left", "grip", "relaxed").point,
    right: HumanHand.offset(body, "right", "grip", "relaxed").point,
  };
  return (
    side: AutoMovieHumanSide,
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const wrist: IAutoMovieMotionHumanHand.IWrist =
      frames[side](posture).place(point);
    const pole: IAutoMovieVector3 = AutoMovieMotionHumanBend.arm(
      body,
      posture,
      side,
      "hang",
    );
    return AutoMovieMotionHumanArmTarget.fromWrist(wrist, pole, {
      ...contacts[side],
    });
  };
}
