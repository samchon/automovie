import type {
  AutoMovieClinicalAxis,
  IAutoMovieAxisFrame,
  IAutoMovieJointPose,
} from "@automovie/interface";

import { prepareToRigAngle } from "../../joint-rom/prepareToRigAngle";

/**
 * Prepare a joint's rig angle on one axis through the caller's frame.
 *
 * A null clinical angle reads as rest, 0.
 */
export function prepareReadRigJointAngle(
  axis: AutoMovieClinicalAxis,
  frame: IAutoMovieAxisFrame | undefined,
): (joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>) => number {
  const rig: (clinical: number | null) => number | null =
    prepareToRigAngle(frame);
  return (joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>): number =>
    rig(joint[axis]) ?? 0;
}
