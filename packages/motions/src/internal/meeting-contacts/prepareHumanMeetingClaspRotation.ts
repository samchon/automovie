import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanMeeting,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  humanMeetingClaspForward,
} from "./humanMeetingClaspForward";

/** Place the clasp's fingers along local positive Z. */
export function prepareHumanMeetingClaspRotation(
  normal: IAutoMovieVector3,
  side: IAutoMovieMotionHumanMeeting.IShareRole["side"],
  turn: number,
): IAutoMovieQuaternion {
  const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.prepareAxisAngle(normal)(turn),
    humanMeetingClaspForward(normal, side),
  );
  return AutoMovieCoreMath.quaternionFromBasis(
    AutoMovieCoreVector3.cross(normal, forward),
    normal,
    forward,
  );
}
