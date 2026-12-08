import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";

/**
 * The shoulder joint of a side on a posture, world metres.
 */
export function humanTravelLeafHoldsLostShoulder(
  body: IAutoMovieMotionHumanActionContext["body"],
  left: boolean,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const bone: AutoMovieHumanoidBone = left ? "leftUpperArm" : "rightUpperArm";
  const index: number = left
    ? AutoMovieEngineBoneIndex.leftUpperArm
    : AutoMovieEngineBoneIndex.rightUpperArm;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, [bone]);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    bone,
  ]);
  return (posture) => bonesOf(resolve(posture).pose)[index]!.worldPosition;
}
