import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanGripFrames } from "./prepareHumanGripFrames";

/**
 * The named phalanges as colliders on the rest hand under a hand's angles:
 * each bone's own capsules from the body's profile, at the bone's resolved
 * frame.
 */
export function prepareHumanGripPhalanges(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
  neighbour?: AutoMovieHumanoidBone,
  overlap?: IAutoMovieCurlChainUntilContact.IRestOverlap,
): (
  joints: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieCurlChainUntilContact.ICollider[] {
  const { frames, capsules } = prepareHumanGripFrames(
    body,
    names,
    neighbour,
    overlap,
  );
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieCurlChainUntilContact.ICollider[] => capsules(frames(joints));
}
