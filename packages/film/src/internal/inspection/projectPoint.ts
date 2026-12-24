import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmView,
  IAutoMoviePoseKeypoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare to place points of the world in a window of a picture, from its left and
 * upper edge in shares of the window.
 *
 * A point behind the camera has no place, so both numbers are NaN.
 */
export function projectPoint(
  { camera, projection: p }: Pick<IAutoMovieFilmView, "camera" | "projection">,
  { left, right, bottom, top }: IAutoMovieDeliveryCrop,
): (
  point: IAutoMovieVector3,
) => Pick<IAutoMoviePoseKeypoint, "x" | "y" | "inFrame"> {
  const inverse: typeof camera.rotation = AutoMovieGeometryQuaternion.inverse(
    camera.rotation,
  );
  return (point): Pick<IAutoMoviePoseKeypoint, "x" | "y" | "inFrame"> => {
    const local: IAutoMovieVector3 =
      AutoMovieGeometryQuaternion.rotateVector(
        inverse,
        AutoMovieGeometryVector3.subtract(point, camera.position),
      );
    const depth: number = -local.z;
    const x: number = depth > 0
      ? ((local.x * (p.near / depth) - p.left) / (p.right - p.left) - left) / (right - left)
      : NaN;
    const y: number = depth > 0
      ? ((p.top - local.y * (p.near / depth)) / (p.top - p.bottom) - top) / (bottom - top)
      : NaN;
    return {
      x,
      y,
      inFrame: depth >= p.near && depth <= p.far && x >= 0 && x <= 1 && y >= 0 && y <= 1,
    };
  };
}
