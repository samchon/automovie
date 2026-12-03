import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { rankHumanTrack } from "./rankHumanTrack";

/*
 * Tracks in the order the evaluator reads them: by rank, each rank in list
 * order. A limb then closes on the body as it finally stands. Each posture
 * track and its goals' track take one slot here, and each track that reads a
 * live input the input's place among the motion's.
 */
export function orderHumanTracks(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  inputs: readonly IAutoMovieMotionHumanPreparedInput[],
): IAutoMovieMotionHumanPreparedTrack[] {
  const ranked: readonly IRanked[] = tracks.map(
    (track: IAutoMovieMotionHumanPreparedTrack): IRanked => ({
      track,
      rank: rankHumanTrack(track),
    }),
  );
  const names: readonly string[] = tracks.flatMap(
    (track: IAutoMovieMotionHumanPreparedTrack): string[] =>
      track.type === "posture" ? [track.name] : [],
  );
  return [0, 1, 2].flatMap(
    (rank: number): IAutoMovieMotionHumanPreparedTrack[] =>
      ranked
        .filter((entry: IRanked): boolean => entry.rank === rank)
        .map(
          ({ track }: IRanked): IAutoMovieMotionHumanPreparedTrack =>
            "input" in track && track.input !== undefined
              ? {
                  ...track,
                  source: inputs.findIndex(
                    (input: IAutoMovieMotionHumanPreparedInput): boolean =>
                      input.name === track.input,
                  ),
                }
              : track.type === "posture"
                ? { ...track, slot: names.indexOf(track.name) }
                : track.type === "goals"
                  ? { ...track, slot: names.indexOf(track.of) }
                  : track,
        ),
  );
}

/* A track and the stage that lays it. */
interface IRanked {
  track: IAutoMovieMotionHumanPreparedTrack;
  rank: ReturnType<typeof rankHumanTrack>;
}
