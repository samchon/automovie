import type {
  IAutoMovieFilmView,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePicturePoint } from "./preparePicturePoint";

/**
 * Project a world point into normalised picture coordinates (y down),
 * returning null outside the near and far clipping planes.
 *
 * @reference [Godot](https://github.com/godotengine/godot): the projection of a point
 * into the picture
 */
export function picturePoint(
  view: Pick<IAutoMovieFilmView, "camera" | "projection">,
  point: IAutoMovieVector3,
): IAutoMovieVector2 | null {
  return preparePicturePoint(view)(point);
}
