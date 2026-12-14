import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

/**
 * Where a posture's hips joint is: its root plus the hips' rest place turned
 * by its heading.
 */
export function prepareHips(
  body: IAutoMovieMotionHumanBody,
): (
  posture: Pick<
    IAutoMovieMotionHumanPosture,
    "root" | "yaw" | "pitch" | "roll"
  >,
) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.hips]!;
  return (
    posture: Pick<
      IAutoMovieMotionHumanPosture,
      "root" | "yaw" | "pitch" | "roll"
    >,
  ): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      posture.root,
      AutoMovieCoreQuaternion.rotateVector(
        humanPostureHeading(posture),
        rest,
      ),
    );
}
