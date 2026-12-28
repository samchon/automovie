import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Read the orientation that four stored numbers from an offset on stand for. */
export function readTrackTurn(
  values: ArrayLike<number>,
  offset: number = 0,
): IAutoMovieQuaternion {
  return AutoMovieGeometryQuaternion.normalize({
    x: values[offset]!,
    y: values[offset + 1]!,
    z: values[offset + 2]!,
    w: values[offset + 3]!,
  });
}
