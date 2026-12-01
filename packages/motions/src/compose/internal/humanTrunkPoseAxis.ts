import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";

/*
 * The hip joints' axis of a posture: their midpoint and the unit direction
 * from the right joint to the left.
 */
export function humanTrunkPoseAxis(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IHumanTrunkPoseAxis {
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  const left: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const right: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!;
  return {
    point: AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        heading,
        AutoMovieEngineVector3.lerp(left, right, 0.5),
      ),
    ),
    axis: AutoMovieEngineQuaternion.rotateVector(
      heading,
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(left, right),
      ),
    ),
  };
}
