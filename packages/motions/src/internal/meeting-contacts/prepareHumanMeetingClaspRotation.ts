import type {
  IAutoMovieMotionHumanMeeting,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import {
  humanMeetingClaspForward,
} from "../../authoring/internal/humanMeetingClaspForward";

/** Place the clasp's fingers along local positive Z. */
export function prepareHumanMeetingClaspRotation(
  normal: IAutoMovieVector3,
  side: IAutoMovieMotionHumanMeeting.IShareRole["side"],
  turn: number,
): IAutoMovieQuaternion {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle(normal)(turn),
    humanMeetingClaspForward(normal, side),
  );
  return AutoMovieEngineMath.quaternionFromBasis(
    AutoMovieEngineVector3.cross(normal, forward),
    normal,
    forward,
  );
}
