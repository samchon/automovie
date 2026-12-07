import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

/** Prepare the observed bones, with the ordinary fit's dependency handling. */
export function prepareReadFootBones(
  body: IAutoMovieMotionHumanActionContext["body"],
  requested: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const bones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body, requested);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
    bones(resolve(posture).pose);
}
