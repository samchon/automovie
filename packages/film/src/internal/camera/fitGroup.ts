import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

/**
 * Place a camera with fixed orientation so every point lies within the four
 * frustum planes, meeting the tighter pair and centering between the other two.
 *
 * @reference [Gaffer](https://github.com/GafferHQ/gaffer): the framing of a bound
 */
export function fitGroup(
  rotation: IAutoMovieQuaternion,
  p: IAutoMovieFilmView.IProjection,
  points: readonly IAutoMovieVector3[],
  work?: IAutoMovieWorkObserver,
): IAutoMovieResolvedCamera | null {
  if (points.length < 2) return null;
  const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    rotation,
  );
  const l: number = p.left / p.near;
  const r: number = p.right / p.near;
  const t: number = p.top / p.near;
  const b: number = p.bottom / p.near;
  let left: number = Infinity;
  let right: number = -Infinity;
  let bottom: number = Infinity;
  let top: number = -Infinity;
  let closest: number = -Infinity;
  let farthest: number = Infinity;
  work?.debit("operations", points.length);
  for (const point of points) {
    const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      inverse,
      point,
    );
    left = Math.min(left, local.x + l * local.z);
    right = Math.max(right, local.x + r * local.z);
    bottom = Math.min(bottom, local.y + b * local.z);
    top = Math.max(top, local.y + t * local.z);
    closest = Math.max(closest, local.z);
    farthest = Math.min(farthest, local.z);
  }
  const z: number = Math.max(
    (right - left) / (r - l),
    (top - bottom) / (t - b),
  );
  const x: number = (left - l * z) / 2 + (right - r * z) / 2;
  const y: number = (bottom - b * z) / 2 + (top - t * z) / 2;
  const position: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    rotation,
    { x, y, z },
  );
  // The depth bounds can clip a member of the group although it lies between the
  // side planes, and the rotated coordinates can overflow.
  return z - closest >= p.near && z - farthest <= p.far &&
    Math.abs(position.x) < Infinity &&
    Math.abs(position.y) < Infinity &&
    Math.abs(position.z) < Infinity
    ? { rotation, position }
    : null;
}
