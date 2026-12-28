import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieQuaternion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare a projector that maps world points into normalised picture
 * coordinates (y down), inverting `view.camera.rotation` once per view instead
 * of once per point.
 */
export function preparePicturePoint(
  view: Pick<IAutoMovieFilmView, "camera" | "projection">,
): (point: IAutoMovieVector3) => IAutoMovieVector2 | null {
  const { camera, projection: p } = view;
  const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    camera.rotation,
  );
  const position: IAutoMovieVector3 = camera.position;
  const width: number = p.right - p.left;
  const height: number = p.top - p.bottom;
  return (point: IAutoMovieVector3): IAutoMovieVector2 | null => {
    const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      inverse,
      AutoMovieGeometryVector3.subtract(point, position),
    );
    if (-local.z < p.near || -local.z > p.far) return null;
    const scale: number = p.near / -local.z;
    const x: number = (local.x * scale - p.left) / width;
    const y: number = (p.top - local.y * scale) / height;
    // Own-arithmetic overflow check on perspective projection division.
    return Math.abs(x) === Infinity || Math.abs(y) === Infinity
      ? null
      : { x, y };
  };
}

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
