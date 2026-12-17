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

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareAssembleHumanPosture } from "../../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import type { IHipOffset as IPrepareHumanFlightDiveLineupHipOffset } from "./IHipOffset";

/** Prepare the hips' offset readers for a body. */
export function prepareHipOffset(
  body: IAutoMovieMotionHumanBody,
  assembly?: ReturnType<typeof prepareAssembleHumanPosture>,
): IPrepareHumanFlightDiveLineupHipOffset {
  const hip: IAutoMovieMotionHumanBody["bones"][number] =
    body.bones[AutoMovieCoreBoneIndex.hips]!;
  if (hip.parent === null)
    return {
      pose: (_posture, rotation): IAutoMovieVector3 =>
        AutoMovieCoreQuaternion.rotateVector(rotation, hip.rest.translation),
      point: (posture): IAutoMovieVector3 =>
        AutoMovieCoreVector3.add(posture.root, AutoMovieCoreQuaternion.rotateVector(humanPostureHeading(posture), hip.rest.translation)),
    };
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = assembly ??
    prepareAssembleHumanPosture(body);
  const hipsAt: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    "hips",
  ]);
  function point(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return hipsAt(assemble(posture).pose)[AutoMovieCoreBoneIndex.hips]!
      .worldPosition;
  }
  return { point, pose: point };
}
