import { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import type { ISequence } from "./ISequence";

/**
 * Every key time of every track of one clip.
 */
export function clipSequence(clip: IAutoMovieClip): ISequence {
  return {
    duration: clip.duration,
    loop: clip.loop,
    times: clip.tracks.flatMap(
      (track: IAutoMovieTrack): number[] => track.times,
    ),
  };
}
