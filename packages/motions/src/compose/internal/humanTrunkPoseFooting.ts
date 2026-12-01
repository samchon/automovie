import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../posture/internal/HUMAN_BONES_FEET";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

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
  const bones: IAutoMovieResolvedBones = poseBones(
    body,
    resolveHumanPosture(body, posture).pose,
    HUMAN_BONES_FEET,
  );
  function at(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    return {
      ankle: bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition,
      rotation: bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldRotation,
    };
  }
  return { left: at("left"), right: at("right") };
}
