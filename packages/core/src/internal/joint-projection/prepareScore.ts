import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { readNormalizedQuaternionScalars } from "../../internal/rotation/readNormalizedQuaternionScalars";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import type { ICandidate } from "./ICandidate";
import { normalizedScore } from "./normalizedScore";

/*
 * A reader of one joint's composition and score.
 */
export function prepareScore(
  compose: IJointComposer,
): (
  local: IAutoMovieQuaternion,
  joint: IAutoMovieJointPose,
  distance: number,
) => ICandidate {
  return (
    local: IAutoMovieQuaternion,
    joint: IAutoMovieJointPose,
    distance: number,
  ): ICandidate => {
    const { x, y, z, w }: IAutoMovieQuaternion = compose(joint);
    return {
      ...readNormalizedQuaternionScalars(x, y, z, w, normalizedScore, local),
      joint,
      quaternion: { x, y, z, w },
      distance,
    };
  };
}
