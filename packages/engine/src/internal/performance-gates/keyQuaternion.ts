import { IAutoMovieQuaternion, IAutoMovieTrack } from "@automovie/interface";

/**
 * Read an admitted linear rotation key in glTF x/y/z/w order.
 */
export function keyQuaternion(
  track: IAutoMovieTrack,
  index: number,
): IAutoMovieQuaternion {
  const offset: number = index * 4;
  return {
    x: track.values[offset]!,
    y: track.values[offset + 1]!,
    z: track.values[offset + 2]!,
    w: track.values[offset + 3]!,
  };
}
