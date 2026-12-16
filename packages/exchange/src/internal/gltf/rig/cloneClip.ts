import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

/** Detach each channel and its keyframe arrays from the inspection. */
export function cloneClip(clip: IAutoMovieClip): IAutoMovieClip {
  return {
    ...clip,
    tracks: clip.tracks.map(
      (track: IAutoMovieTrack): IAutoMovieTrack => ({
        ...track,
        channel: { ...track.channel },
        times: [...track.times],
        values: [...track.values],
      }),
    ),
  };
}
