import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
 * A posture tilted about its hip joint: the pitch and the roll are added and
 * the root is moved so the hips stay where they were. A standing body leans
 * from the hips up while its legs stay on their feet; a tilt about the root,
 * which lies on the floor, would swing the hips away by their height times
 * the tilt's sine and pull the feet off their plants.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter more: The pitch and the roll added, degrees.
 * Returns: The tilted posture.
 */
export function humanTrunkPosePivot(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  more: IAutoMovieMotionHumanLean.IAngles,
): IAutoMovieMotionHumanPosture {
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const held: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    posture.root,
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      hips,
    ),
  );
  const tilted: IAutoMovieMotionHumanPosture = {
    ...posture,
    pitch: posture.pitch + more.pitch,
    roll: posture.roll + more.roll,
  };
  return {
    ...tilted,
    root: AutoMovieEngineVector3.subtract(
      held,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(tilted),
        hips,
      ),
    ),
  };
}
