import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import { prepareWrittenHumanSeeds } from "../prepareWrittenHumanSeeds";

/**
 * Resolve the call's observed frames under the canonical demand guards, each
 * goal limb placed at the swivel its written joints give it
 * (`writtenHumanSeeds`), never swept cold at every read.
 */
export function prepareResolved(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[] | undefined,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const seeds: ReturnType<typeof prepareWrittenHumanSeeds> =
    prepareWrittenHumanSeeds(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
    read(resolve(posture, { near: seeds(posture) }).pose);
}
