import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";

/**
 * A goal given in a frame, in the world: its point and bend placed by the
 * frame, its rotation composed after the frame's.
 */
export function worldHumanLimbGoal(
  frame: IAutoMovieRigidTransform,
  goal: IHumanLimbKey["goal"],
): IAutoMovieHumanLimbGoal {
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.preparePoint(frame);
  return {
    ...goal,
    point: place(goal.point),
    bend: place(goal.bend),
    rotation: AutoMovieCoreQuaternion.multiply(frame.rotation, goal.rotation),
  };
}
