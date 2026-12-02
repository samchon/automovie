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
export function prepareHumanTrunkPoseAxis(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkPoseAxis {
  const left: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const right: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!;
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    left,
    right,
  )(0.5);
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(left, right),
  );
  return (posture: IAutoMovieMotionHumanPosture): IHumanTrunkPoseAxis => {
    const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
    return {
      point: AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineQuaternion.rotateVector(heading, middle),
      ),
      axis: AutoMovieEngineQuaternion.rotateVector(heading, across),
    };
  };
}
