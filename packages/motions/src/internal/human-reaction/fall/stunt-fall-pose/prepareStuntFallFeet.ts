import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import type { IHumanPoseBones } from "../../../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../../../posture/internal/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../../../posture/internal/prepareResolveHumanPosture";
import type { IStuntFallFeet } from "./IStuntFallFeet";
import type { IStuntFallFoot } from "./IStuntFallFoot";

/**
 * Prepare the feet of a placed posture, where it stands: each ankle and foot
 * rotation, world.
 * Parameter body: The canonical motion body.
 * Returns: The reader of both feet by the posture, placed.
 */
export function prepareStuntFallFeet(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IStuntFallFeet {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const every: IHumanPoseBones = preparePoseBones(body);
  return (posture: IAutoMovieMotionHumanPosture): IStuntFallFeet => {
    const bones: IAutoMovieResolvedBones = every(resolve(posture).pose);
    return {
      left: footAt(bones[AutoMovieEngineBoneIndex.leftFoot]!),
      right: footAt(bones[AutoMovieEngineBoneIndex.rightFoot]!),
    };
  };
}

/*
 * A resolved foot bone as the foot it stands on: its ankle and foot rotation.
 */
function footAt(bone: IAutoMovieResolvedBone): IStuntFallFoot {
  return {
    ankle: { ...bone.worldPosition },
    rotation: { ...bone.worldRotation },
  };
}
