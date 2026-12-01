import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../posture/internal/HUMAN_BONES_FEET";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * Where a posture puts each foot: its ankle and its rotation as the posture
 * resolves, whether its legs are goals or joint angles alone.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Returns: Each foot's placement, world frame.
 */
export function humanTrunkPoseFooting(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, posture, undefined, {}, resolution).pose,
    resolution(),
    HUMAN_BONES_FEET,
  );
  function at(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    return {
      ankle: bones.get(`${side}Foot`)!.worldPosition,
      rotation: bones.get(`${side}Foot`)!.worldRotation,
    };
  }
  return { left: at("left"), right: at("right") };
}
