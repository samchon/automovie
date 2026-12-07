import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";

/**
 * One posed shoulder.
 */
export function prepareShoulder(
  body: IAutoMovieMotionHumanBody,
  left: boolean,
): (at: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const bone: AutoMovieHumanoidBone = left ? "leftUpperArm" : "rightUpperArm";
  const slot: number = AutoMovieEngineBoneIndex[bone];
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    bone,
  ]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (at: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    bones(resolve(at).pose)[slot]!.worldPosition;
}
