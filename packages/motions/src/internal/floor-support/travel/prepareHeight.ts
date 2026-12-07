import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../body-kinematics/prepareResolveHumanPosture";

/**
 * The negated minimum over every bone-origin height of a posture, metres.
 */
export function prepareHeight(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const every: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  return (posture: IAutoMovieMotionHumanPosture): number => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const bones: IAutoMovieResolvedBones = every(pose);
    let lowest: number = Infinity;
    for (const bone of bones)
      if (bone !== undefined) lowest = Math.min(lowest, bone.worldPosition.y);
    return -lowest;
  };
}
