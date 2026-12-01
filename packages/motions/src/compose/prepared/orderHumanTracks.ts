import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import { rankHumanTrack } from "./rankHumanTrack";

/*
 * Tracks in the order the evaluator reads them: by rank, each rank in list
 * order. A limb then closes on the body as it finally stands. Each posture
 * track and its goals' track take one slot here.
 */
export function orderHumanTracks(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
): IAutoMovieMotionHumanPreparedTrack[] {
  const names: readonly string[] = tracks.flatMap(
    (track: IAutoMovieMotionHumanPreparedTrack): string[] =>
      track.type === "posture" ? [track.name] : [],
  );
  return [0, 1, 2].flatMap(
    (rank: number): IAutoMovieMotionHumanPreparedTrack[] =>
      tracks
        .filter(
          (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
            rankHumanTrack(track) === rank,
        )
        .map(
          (
            track: IAutoMovieMotionHumanPreparedTrack,
          ): IAutoMovieMotionHumanPreparedTrack =>
            track.type === "posture"
              ? { ...track, slot: names.indexOf(track.name) }
              : track.type === "goals"
                ? { ...track, slot: names.indexOf(track.of) }
                : track,
        ),
  );
}
