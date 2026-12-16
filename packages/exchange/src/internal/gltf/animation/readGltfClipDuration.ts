import type { IAutoMovieTrack } from "@automovie/interface";

/** Read the latest terminal key time, with a zero duration for an empty clip. */
export function readGltfClipDuration(
  tracks: readonly Pick<IAutoMovieTrack, "times">[],
): number {
  return tracks.reduce(
    (maximum, track) => Math.max(maximum, track.times[track.times.length - 1]!),
    0,
  );
}
