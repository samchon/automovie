import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../internal/motionHumanChannel";

/*
 * Tracks in the order the evaluator reads them: the root's, then the trunk's
 * and the head's, then the limbs' and what hangs from them, each rank in list
 * order. A limb then closes on the body as it finally stands.
 */
export function orderHumanTracks(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
): IAutoMovieMotionHumanPreparedTrack[] {
  return [0, 1, 2].flatMap(
    (rank: number): IAutoMovieMotionHumanPreparedTrack[] =>
      tracks.filter(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          rankOf(track) === rank,
      ),
  );
}

/*
 * A track's rank.
 */
function rankOf(track: IAutoMovieMotionHumanPreparedTrack): number {
  if (track.type === "root") return 0;
  if (track.type === "limb" || track.type === "prop") return 2;
  const channel: AutoMovieMotionHumanChannel = motionHumanChannel(
    track.type === "joint" ? track.bone : track.bones[track.bones.length - 1]!,
  );
  return channel === "trunk" || channel === "head" ? 1 : 2;
}
