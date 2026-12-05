import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanLimbFitFrame,
} from "@automovie/interface";

import { frameHumanLimbPoint } from "./frameHumanLimbPoint";

/**
 * A goal in the frame: its point and bend moved and its rotation turned;
 * everything else as it is, its contact too, which lies in the end joint's
 * own rest frame (`HumanPosture.IGoal.contact`) and turns with the joint.
 * Parameter frame: The frame.
 * Parameter goal: The goal, attached to no bone and naming no collider.
 * Returns: The goal in the frame.
 */
export function frameHumanLimbGoal(
  frame: IAutoMovieMotionHumanLimbFitFrame.IFrame,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieHumanLimbGoal {
  return {
    ...goal,
    point: frameHumanLimbPoint(frame, goal.point),
    bend: frameHumanLimbPoint(frame, goal.bend),
    ...(goal.rotation === undefined
      ? {}
      : { rotation: AutoMovieEngineQuaternion.multiply(frame.into, goal.rotation) }),
  };
}
