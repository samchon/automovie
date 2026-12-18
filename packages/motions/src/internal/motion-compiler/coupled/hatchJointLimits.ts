import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPartJointLimits,
} from "@automovie/interface";

import type { IMotionHatching } from "../terms/IMotionHatching";
import type { IMotionJointTerm } from "../terms/IMotionJointTerm";

/**
 * State narrowed joint ranges as one bound on the joints' values.
 *
 * TrajOpt's `JointPosTermInfo::hatch` (`trajopt/src/problem_description.cpp`),
 * whose tolerances bound each joint over `first_step` to `last_step`.
 */
export function hatchJointLimits<Instant extends string>(
  { props }: IAutoMovieMotionHumanPartJointLimits<Instant>,
  { path }: Pick<IMotionHatching<Instant>, "path">,
): readonly [IMotionJointTerm<Instant>] {
  return [{
    type: "joint",
    path,
    role: "constraint",
    interval: { start: props.start, end: props.end },
    bones: Object.keys(props.joints) as AutoMovieHumanoidBone[],
    reads: { bones: [], entities: [] },
    quantity: "value",
    joints: props.joints,
  }];
}
