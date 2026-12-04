import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import type { IHumanPoseBones } from "../../../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../../../posture/internal/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../../../posture/internal/prepareResolveHumanPosture";

/**
 * Reuse the bone demand when measuring different postures at root zero.
 */
export function prepareAtOrigin(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
  const frames: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones => {
    const placed: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: { x: 0, y: 0, z: 0 },
    };
    return frames(resolve(placed).pose);
  };
}
