import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

// Gaffer 1ed7cca1bb0f FramingConstraint.cpp:265–332,513–562 and Blender
// a9adc6870907 camera.cc:942–1018. Each point bounds the camera on four
// planes. Meet the tighter pair and center between the other two planes.
/**
 * @reference [Gaffer](https://github.com/GafferHQ/gaffer): the framing of a bound
 * @reference [Blender](https://github.com/blender/blender): the camera fitted to points
 * by four planes, its principle alone
 */
export function fitGroup(
  rotation: IAutoMovieQuaternion,
  p: IAutoMovieFilmView.IProjection,
  points: readonly IAutoMovieVector3[],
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
  }
  const z: number = Math.max(
    (right - left) / (r - l),
    (top - bottom) / (t - b),
  );
  // Own-arithmetic overflow check on frustum plane intersection division.
  if (z <= closest || Math.abs(z) === Infinity) return null;
  const x: number = (left - l * z) / 2 + (right - r * z) / 2;
  const y: number = (bottom - b * z) / 2 + (top - t * z) / 2;
  const position: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    rotation,
    { x, y, z },
  );
  // Own-arithmetic overflow check on rotated camera coordinates.
  return Math.abs(position.x) === Infinity || Math.abs(position.y) === Infinity || Math.abs(position.z) === Infinity
    ? null
    : { rotation, position };
}
