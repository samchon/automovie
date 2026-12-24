import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
  IAutoMovieMotionMoved as Moved,
} from "@automovie/interface";

import { prepareEntityRig } from "./prepareEntityRig";

/** Attach a fixed rig to a prepared world trajectory. */
export function rigidReader(
  entity: IAutoMovieEntity | undefined,
  start: number,
  end: number,
  instants: IAutoMovieMotionEntityPlan.IInstant[],
  root: (time: number) => IAutoMovieRigidTransform,
  rate: Moved.IBody["rate"] = () => null,
): Moved.IBody | null {
  const rig = entity ? prepareEntityRig(entity, new Set()) : null;
  function pose(time: number): IAutoMovieMotionPose {
    return { root: root(time), travels: {}, links: {} };
  }
  if (entity && !rig?.admits(pose(start))) return null;
  return {
    entity,
    start,
    end,
    root,
    pose,
    rate,
    instants,
    cycles: [],
    frame: (type, id, time) => rig ? rig.frame(pose(time), type, id) : null,
  };
}
