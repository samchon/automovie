import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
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
    AutoMovieCoreVector3.add(frame.translation, offset(frame));
}
