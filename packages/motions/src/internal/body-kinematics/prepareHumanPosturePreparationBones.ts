import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPosturePreparationPrepared } from "../posture-curves/IHumanPosturePreparationPrepared";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * Observe a preparation's solve through FK without exposing its pose.
 * Parameter body: The body the preparations are solved on.
 * Parameter requested: The bones observed; every bone when absent.
 * Returns: The reader of a preparation's bones.
 */
export function prepareHumanPosturePreparationBones(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (prepared: IHumanPosturePreparationPrepared) => IAutoMovieResolvedBones {
  const bones = preparePoseBones(body, requested);
  return (prepared: IHumanPosturePreparationPrepared): IAutoMovieResolvedBones =>
    bones(prepared.source.solved.pose);
}
