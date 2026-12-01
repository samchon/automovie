import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanLimbKey } from "./IHumanLimbKey";

/*
 * A goal given in a frame, in the world: its point and bend placed by the
 * frame, its rotation composed after the frame's.
 */
export function worldHumanLimbGoal(
  frame: IAutoMovieRigidTransform,
  goal: IHumanLimbKey["goal"],
): IAutoMovieHumanLimbGoal {
  return {
    ...goal,
    point: AutoMovieEngineRigidTransform.point(frame, goal.point),
    bend: AutoMovieEngineRigidTransform.point(frame, goal.bend),
    rotation: AutoMovieEngineQuaternion.multiply(frame.rotation, goal.rotation),
  };
}
