import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

// Godot 7c97c297793c camera_3d.cpp:410–431,565–588. Reject clipped depths
// before perspective division and convert to picture coordinates, y down.
/**
 * @reference [Godot](https://github.com/godotengine/godot): the projection of a point
 * into the picture
 */
export function picturePoint(view: Pick<IAutoMovieFilmView, "camera" | "projection">,
  point: IAutoMovieVector3): IAutoMovieVector2 | null {
  const { camera, projection: p } = view;
  const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(camera.rotation),
    AutoMovieGeometryVector3.subtract(point, camera.position),
  );
  if (-local.z < p.near || -local.z > p.far) return null;
  const scale: number = p.near / -local.z;
  const x: number = (local.x * scale - p.left) / (p.right - p.left);
  const y: number = (p.top - local.y * scale) / (p.top - p.bottom);
  // Own-arithmetic overflow check on perspective projection division.
  return Math.abs(x) === Infinity || Math.abs(y) === Infinity ? null : { x, y };
}
