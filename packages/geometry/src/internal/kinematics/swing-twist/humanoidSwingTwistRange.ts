import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
} from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { HUMANOID_SWING_TWIST } from "./HUMANOID_SWING_TWIST";
import { prepareSwingTwistRange } from "./prepareSwingTwistRange";
import { swingTwistRangeOf } from "./swingTwistRangeOf";

export function humanoidSwingTwistRange(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint,
): IAutoMoviePreparedJointRotationFrame | undefined {
  const shared =
    HUMANOID_SWING_TWIST[BONE_INDEX[bone]];
  if (shared?.constraint === constraint) return shared;
  const frame: IAutoMovieJointRotationFrame | undefined = swingTwistRangeOf(
    bone,
  );
  return frame === undefined
    ? undefined
    : prepareSwingTwistRange(bone, frame, constraint);
}
