import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { prepareProjectedHumanFrameInclude } from "../frame-composition/prepareProjectedHumanFrameInclude";
import { prepareAssembleSelectedHumanPosture } from "./prepareAssembleSelectedHumanPosture";

/**
 * Read direct joint channels of a posture before its separate limb goals
 * apply. Clamp only the requested ancestors, in skeleton order. The assembly
 * retains the root transform and the original goal admission.
 */
export function prepareDirectPostureBones(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
  const closure: Set<AutoMovieHumanoidBone> = new Set();
  for (const bone of requested)
    prepareProjectedHumanFrameInclude(body, closure, bone);
  const assemble: ReturnType<typeof prepareAssembleSelectedHumanPosture> =
    prepareAssembleSelectedHumanPosture(
      body,
      body.skeleton.bones.filter(({ bone }: IAutoMovieBone): boolean =>
        closure.has(bone),
      ),
    );
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(requested);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
    demand.map(assemble(posture).pose);
}
