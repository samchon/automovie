import { IAutoMovieTrack, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The velocity of a linear vector track between key `index` and the next.
 */
export function keyStepVelocity(
  track: IAutoMovieTrack,
  index: number,
): IAutoMovieVector3 {
  const seconds: number = track.times[index + 1]! - track.times[index]!;
  const at: number = index * 3;
  return {
    x: (track.values[at + 3]! - track.values[at]!) / seconds,
    y: (track.values[at + 4]! - track.values[at + 1]!) / seconds,
    z: (track.values[at + 5]! - track.values[at + 2]!) / seconds,
  };
}
