import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
 * A posture turned rigidly about a world point: the pitch and the roll are
 * added and the root is moved so the point keeps its place in the body's own
 * frame. A body tipped about its ankles (a broken base, a lean against a
 * pull) turns so, its planted legs then solved again at the ankles.
 * Returns: The reader of the turned posture from a posture, the point turned
 * about, world metres, and the pitch and the roll added, degrees; the posture's
 * own root and heading when nothing is added.
 */
export function prepareHumanTrunkPoseAbout(): (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
  more: IAutoMovieMotionHumanLean.IAngles,
) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    more: IAutoMovieMotionHumanLean.IAngles,
  ): IAutoMovieMotionHumanPosture => {
    const own: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(humanPostureHeading(posture)),
      AutoMovieEngineVector3.subtract(point, posture.root),
    );
    const tilted: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: posture.pitch + more.pitch,
      roll: posture.roll + more.roll,
    };
    return {
      ...tilted,
      root: AutoMovieEngineVector3.subtract(
        point,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(tilted),
          own,
        ),
      ),
    };
  };
}
