import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareJointRomScan } from "./prepareJointRomScan";

export function prepareJointRomOvershoot(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint | null,
  rig?: IAutoMoviePreparedJointRotationFrame,
): (joint: IAutoMovieJointPose, rotation?: IAutoMovieQuaternion) => number {
  if (constraint === null)
    return (
      _joint: IAutoMovieJointPose,
      _rotation?: IAutoMovieQuaternion,
    ): number => 0;
  return prepareJointRomScan(bone, constraint, rig);
}
