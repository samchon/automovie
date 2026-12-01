import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import { rankHumanTrack } from "./rankHumanTrack";

/*
 * Tracks in the order the evaluator reads them: by rank, each rank in list
 * order. A limb then closes on the body as it finally stands.
 */
export function orderHumanTracks(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
): IAutoMovieMotionHumanPreparedTrack[] {
  return [0, 1, 2].flatMap(
    (rank: number): IAutoMovieMotionHumanPreparedTrack[] =>
      tracks.filter(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          rankHumanTrack(track) === rank,
      ),
  );
}
