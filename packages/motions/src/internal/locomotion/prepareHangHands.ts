import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHangHand as prepareHand } from "./prepareHangHand";

/**
 * A hand's goal on a bar it grips from in front, such as a ladder's rung or
 * rail: the grip socket on the bar's line, the thumb along the bar, and the
 * elbow kept on its anatomical side by a pole the trunk carries through the
 * reach. Each goal is an ordinary bounded two-bone fit.
 * Parameter body: The climber's measured skeleton and grip geometry.
 * Returns: By the bar's outward world normal, toward the climber, and its world
 * axis, level and square to the normal when absent, then by the hand, its limb
 * goal at a grip point.
 */
export function prepareHangHands(
  body: IAutoMovieMotionHumanBody,
): (
  normal: IAutoMovieVector3,
  along?: IAutoMovieVector3,
) => (
  side: AutoMovieHumanSide,
) => (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const left: ReturnType<typeof prepareHand> = prepareHand(body, "left");
  const right: ReturnType<typeof prepareHand> = prepareHand(body, "right");
  return (
    normal,
    along = AutoMovieEngineVector3.cross({ x: 0, y: 1, z: 0 }, normal),
  ) => {
    // The grip socket points toward the thumb along the grasped cylinder.
    const leftGoal: ReturnType<typeof left> = left(normal, along);
    const rightGoal: ReturnType<typeof right> = right(
      normal,
      AutoMovieEngineVector3.scale(along, -1),
    );
    return (side) => (side === "left" ? leftGoal : rightGoal);
  };
}
