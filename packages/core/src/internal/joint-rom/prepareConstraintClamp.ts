import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
} from "@automovie/interface";

import { declareOwnedClamp } from "./declareOwnedClamp";
import { prepareConstraintPair } from "./prepareConstraintPair";

/*
 * Shared constraint gate and closure delegating every projection to
 * prepareClampJointRom's reader. The supplied reader still runs exactly once for
 * a constrained joint; only internal standalone/indexed readers omit their own
 * unused box/cone frames. The clamp carries the constraint it was made from.
 */
export function prepareConstraintClamp(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint | null,
  readRig: () => IAutoMovieJointRotationFrame | undefined,
): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
  return declareOwnedClamp(
    prepareConstraintPair(bone, constraint, readRig).joint,
    constraint,
  );
}
