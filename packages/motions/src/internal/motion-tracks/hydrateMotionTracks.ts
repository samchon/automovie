import type { AutoMovieMotionTracks } from "../../primitives/human/perform/AutoMovieMotionTracks";

/** Retain the exact requested clocks even across discontinuities and random seeks. */
export function hydrateMotionTracks(
  baked: AutoMovieMotionTracks.IBaked,
): AutoMovieMotionTracks.IPlayback {
  const index: Map<number, AutoMovieMotionTracks.ISample> = new Map();
  for (const sample of baked.samples) {
    const time: number = sample.time;
    if (index.has(time))
      throw new Error(`Duplicate motion sample at ${time} s`);
    index.set(time, sample);
  }
  return {
    verdicts: baked.verdicts,
    time(t: number): AutoMovieMotionTracks.ISample {
      const sample: AutoMovieMotionTracks.ISample | undefined = index.get(t);
      if (sample === undefined)
        throw new RangeError(`No baked motion sample at ${t} s`);
      return sample;
    },
  };
}
