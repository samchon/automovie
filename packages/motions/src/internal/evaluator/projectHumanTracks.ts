import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareReadsPreparedTrack } from "../prepared-track-sampling/prepareReadsPreparedTrack";
import { humanTrackDependencies } from "./humanTrackDependencies";

/**
 * Select a command's lower tracks before binding their solvers or live inputs.
 * Inspect each track at its own opening to include every possible interval.
 * Runtime selection still respects overlapping windows and the terminal key.
 */
export function projectHumanTracks(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  channels: readonly AutoMovieMotionHumanChannel[],
): IAutoMovieMotionHumanPrepared {
  const demand: AutoMovieMotionHumanChannel[] = [...channels];
  const selected: IAutoMovieMotionHumanPreparedTrack[] = [];
  const sources: Set<number> = new Set();
  for (let i: number = motion.tracks.length - 1; i >= 0; --i) {
    const track: IAutoMovieMotionHumanPreparedTrack = motion.tracks[i]!;
    if (!prepareReadsPreparedTrack(track)(track.start, demand)) continue;
    selected.push(track);
    if (track.source !== undefined) sources.add(track.source);
    for (const channel of humanTrackDependencies(body, track) ?? [])
      if (!demand.includes(channel)) demand.push(channel);
  }
  const indices: number[] = [];
  const inputs: IAutoMovieMotionHumanPreparedInput[] = [];
  for (const [index, input] of motion.inputs.entries()) {
    if (!sources.has(index)) continue;
    indices[index] = inputs.length;
    inputs.push(input);
  }
  return {
    ...motion,
    inputs,
    tracks: selected.reverse().map(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): IAutoMovieMotionHumanPreparedTrack =>
        track.source === undefined
          ? track
          : { ...track, source: indices[track.source] ?? track.source },
    ),
  };
}
