import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset } from "./prepareOffset";

/**
 * A reader of a point of a frame's space in the world, by the frame.
 */
export function preparePlace(
  point: IAutoMovieVector3,
): (frame: IAutoMovieTransform) => IAutoMovieVector3 {
  const offset: (frame: IAutoMovieTransform) => IAutoMovieVector3 =
    prepareOffset(point);
  return (frame: IAutoMovieTransform): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.add(frame.translation, offset(frame));
}
