import type {
  IAutoMovieInspectionCamera,
  IAutoMoviePinholeCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";

/**
 * Restate an applied WebGL projection as the pinhole camera of COLMAP
 * f2b7f77805, `src/colmap/sensor/models/pinhole.h`
 * `PinholeCameraModel::ImgFromCam`.
 *
 * A clip position `(P00 x + P02 z, P11 y + P12 z, _, -z)` divided by `-z` and
 * mapped to the raster from its top left corner is affine in `x / -z` and
 * `y / -z`, so its coefficients are the intrinsics. Negating the view's Y and
 * Z axes turns the WebGL camera axes into COLMAP's.
 *
 * Throw `RangeError` for an orthographic, skewed or tilted projection, and for
 * a view that also scales or mirrors, because no pinhole camera states them.
 */
export function readPinholeCamera(
  projection: IAutoMovieInspectionCamera.IProjectionIdentity,
): IAutoMoviePinholeCamera {
  const { width, height, worldToView: v, viewToClip: p } = projection;
  if (
    [1, 3, 4, 7, 12, 13, 15].some((index: number): boolean => p[index] !== 0) ||
    p[11] !== -1 ||
    !(p[0]! > 0) ||
    !(p[5]! > 0)
  )
    throw new RangeError(
      `A pinhole camera needs a perspective projection without skew, but the view-to-clip matrix is [${p.join(", ")}]`,
    );
  function axis(column: number): IAutoMovieVector3 {
    return {
      x: v[column * 4]!,
      y: -v[column * 4 + 1]!,
      z: -v[column * 4 + 2]!,
    };
  }
  const [x, y, z]: IAutoMovieVector3[] = [axis(0), axis(1), axis(2)];
  if (!isRotation(x!, y!, z!))
    throw new RangeError(
      `A pinhole camera needs a rigid view, but the world-to-view matrix is [${v.join(", ")}]`,
    );
  return {
    fx: (p[0]! * width) / 2,
    fy: (p[5]! * height) / 2,
    cx: ((1 - p[8]!) * width) / 2,
    cy: ((1 + p[9]!) * height) / 2,
    rotation: quaternionFromBasis(x!, y!, z!),
    translation: axis(3),
  };
}

/** Whether three columns are a right-handed orthonormal frame. */
function isRotation(
  x: IAutoMovieVector3,
  y: IAutoMovieVector3,
  z: IAutoMovieVector3,
): boolean {
  const cross: IAutoMovieVector3 = {
    x: x.y * y.z - x.z * y.y,
    y: x.z * y.x - x.x * y.z,
    z: x.x * y.y - x.y * y.x,
  };
  return (
    Math.abs(Math.hypot(x.x, x.y, x.z) - 1) <= RIGID &&
    Math.abs(Math.hypot(y.x, y.y, y.z) - 1) <= RIGID &&
    Math.hypot(cross.x - z.x, cross.y - z.y, cross.z - z.z) <= RIGID
  );
}

/** Rounding a camera rotation keyed in single precision can leave behind. */
const RIGID: number = 1e-6;
