import type { IAutoMovieTrack } from "@automovie/interface";

/** A STEP track changes at every key after its first, including its last key. */
export function stepsAt(track: IAutoMovieTrack, time: number): boolean {
  return (
    track.interpolation === "step" &&
    time > track.times[0]! &&
    track.times.includes(time)
  );
}
