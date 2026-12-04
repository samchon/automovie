import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../../compose/prepared/IHumanLimbKey";

/*
 * A goal given in a frame, in the world: its point and bend placed by the
 * frame, its rotation composed after the frame's.
 */
export function worldHumanLimbGoal(
  frame: IAutoMovieRigidTransform,
  goal: IHumanLimbKey["goal"],
): IAutoMovieHumanLimbGoal {
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  return {
    ...goal,
    point: place(goal.point),
    bend: place(goal.bend),
    rotation: AutoMovieEngineQuaternion.multiply(frame.rotation, goal.rotation),
  };
}
