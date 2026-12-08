import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { readNormalizedQuaternion } from "../../internal/rotation/readNormalizedQuaternion";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import type { IComposed } from "./IComposed";
import { unsignedMiss } from "./unsignedMiss";

/*
 * A reader of a joint composed and scored against the target.
 */
export function prepareComposition(
  compose: IJointComposer,
): (
  local: IAutoMovieQuaternion,
) => (joint: IAutoMovieJointPose) => IComposed {
  return (
    local: IAutoMovieQuaternion,
  ): ((joint: IAutoMovieJointPose) => IComposed) =>
    (joint: IAutoMovieJointPose): IComposed => {
      const quaternion: IAutoMovieQuaternion = compose(joint);
      return {
        joint,
        quaternion,
        error: readNormalizedQuaternion(quaternion, unsignedMiss, local),
      };
    };
}
