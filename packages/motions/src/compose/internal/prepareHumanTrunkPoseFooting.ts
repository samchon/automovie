import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../internal/body-kinematics/HUMAN_BONES_FEET";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * Where a posture puts each foot: its ankle and its rotation as the posture
 * resolves, whether its legs are goals or joint angles alone.
 * Parameter body: The body.
 * Returns: The reader of a posture's feet, each foot's placement in the world
 * frame.
 */
export function prepareHumanTrunkPoseFooting(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
) => Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_FEET,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> => {
    const bones: IAutoMovieResolvedBones = posed(resolve(posture).pose);
    const left: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex.leftFoot]!;
    const right: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex.rightFoot]!;
    return {
      left: { ankle: left.worldPosition, rotation: left.worldRotation },
      right: { ankle: right.worldPosition, rotation: right.worldRotation },
    };
  };
}
