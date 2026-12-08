import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

/** Build the clip fixture shared by the sequence checks. */
export function clip(
  id: string,
  duration: number,
  loop: IAutoMovieClip["loop"],
  tracks: IAutoMovieTrack[],
): IAutoMovieClip {
  return { id, name: null, duration, loop, tracks };
}
