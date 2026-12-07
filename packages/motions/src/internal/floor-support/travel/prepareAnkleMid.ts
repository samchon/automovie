import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../body-kinematics/HUMAN_BONES_FEET";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../body-kinematics/prepareResolveHumanPosture";

/**
 * The middle of a posture's two ankles.
 */
export function prepareAnkleMid(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const feet: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_FEET,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const bones: IAutoMovieResolvedBones = feet(resolve(posture).pose);
    const l: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
    const r: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
    return { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2, z: (l.z + r.z) / 2 };
  };
}
