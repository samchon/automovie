import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "./IHumanPoseBones";
import type { IArm } from "./prepare-human-guard/IArm";
import { horizontal } from "./prepare-human-guard/horizontal";
import { prepareArm } from "./prepare-human-guard/prepareArm";
import { preparePoseBones } from "./preparePoseBones";

/** Read both hand targets on the same trunk the arm fits will use. */
export function preparePosedHumanGuard(
  body: IAutoMovieMotionHumanBody,
  lead: AutoMovieHumanSide,
  style?: IAutoMovieMotionHumanGuard.Style,
): (
  pose: IAutoMoviePose,
) => Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal> {
  const regions: IAutoMovieMotionHumanBody["surfaces"]["regions"] =
    body.surfaces.regions;
  const frames: IHumanPoseBones = preparePoseBones(body, [
    regions.face.bone,
    regions.jawLeft.bone,
    regions.jawRight.bone,
    regions.earLeft.bone,
    regions.earRight.bone,
    "leftUpperArm",
    "rightUpperArm",
  ]);
  const face: number = AutoMovieCoreBoneIndex[regions.face.bone];
  const looking: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal(
    regions.face,
  );
  const left: IArm = prepareArm(body, "left", lead, style);
  const right: IArm = prepareArm(body, "right", lead, style);
  return (
    pose: IAutoMoviePose,
  ): Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal> => {
    const bones: IAutoMovieResolvedBones = frames(pose);
    const forward: IAutoMovieVector3 = horizontal(looking(bones[face]!));
    return { leftArm: left(bones, forward), rightArm: right(bones, forward) };
  };
}
