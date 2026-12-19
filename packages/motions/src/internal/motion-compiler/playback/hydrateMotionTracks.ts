import type { AutoMovieMotionPlaybackCompiler } from "../../../compiler/AutoMovieMotionPlaybackCompiler";

/** Retain the exact requested clocks even across discontinuities and random seeks. */
export function hydrateMotionTracks(
  baked: AutoMovieMotionPlaybackCompiler.IBakedTracks,
): AutoMovieMotionPlaybackCompiler.ITracksPlayback {
  const index: Map<number, AutoMovieMotionPlaybackCompiler.ITrackSample> =
    new Map();
  for (const sample of baked.samples) {
    const time: number = sample.time;
    if (index.has(time))
      throw new Error(`Duplicate motion sample at ${time} s`);
    index.set(time, sample);
  }
  return {
    verdicts: baked.verdicts,
    time(t: number): AutoMovieMotionPlaybackCompiler.ITrackSample {
      const sample: AutoMovieMotionPlaybackCompiler.ITrackSample | undefined =
        index.get(t);
      if (sample === undefined)
        throw new RangeError(`No baked motion sample at ${t} s`);
      return sample;
    },
  };
}
