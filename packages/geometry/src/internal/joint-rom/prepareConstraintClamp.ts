import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
} from "@automovie/interface";

import { declareOwnedClamp } from "./declareOwnedClamp";
import { prepareConstraintPair } from "./prepareConstraintPair";

/** Bind the resolved constraint and read its frame only for a swing-twist gate. */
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
