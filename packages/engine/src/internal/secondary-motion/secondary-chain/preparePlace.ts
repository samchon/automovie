import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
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
    AutoMovieEngineVector3.add(frame.translation, offset(frame));
}
