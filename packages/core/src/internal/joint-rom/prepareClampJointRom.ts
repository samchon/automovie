import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMoviePreparedJointRotationFrame,
} from "@automovie/interface";

import { prepareClampJointRomValues } from "./prepareClampJointRomValues";

export function prepareClampJointRom(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint,
  rig?: IAutoMoviePreparedJointRotationFrame,
): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
  const clamp: ReturnType<typeof prepareClampJointRomValues> =
    prepareClampJointRomValues(bone, constraint, rig);
  return (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
    clamp(joint.flexion, joint.abduction, joint.twist, joint);
}
