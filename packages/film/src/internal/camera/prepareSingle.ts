import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieShotSingle,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISingleGate } from "./ISingleGate";
import { aimRotation } from "./aimRotation";

// Godot 7c97c297793c scene/3d/camera_3d.cpp:410–431 and
// tests/scene/test_camera_3d.cpp:345–367 give the ray through the target.
/**
 * @reference [Godot](https://github.com/godotengine/godot): the ray through a place of
 * the picture
 */
export function prepareSingle(
  p: IAutoMovieFilmView.IProjection,
  goal: Pick<IAutoMovieShotSingle, "point" | "bearing" | "top" | "bottom" | "up">,
): ISingleGate | null {
  const { point, bearing, top, bottom, up = { x: 0, y: 1, z: 0 } } = goal;
  if (top < 0 || bottom > 1 || top >= bottom ||
    point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return null;
  const height: number = p.top - p.bottom;
  const ray: IAutoMovieVector3 = {
    x: p.left + point.x * (p.right - p.left),
    y: p.top - point.y * height,
    z: -p.near,
  };
  const origin: IAutoMovieResolvedCamera = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const rotation: IAutoMovieQuaternion | null = aimRotation(
    origin,
    AutoMovieGeometryVector3.scale(bearing, -1),
    ray,
    up,
  );
  if (!rotation) return null;
  const upper: number = (p.top - top * height) / p.near;
  const lower: number = (p.top - bottom * height) / p.near;
  const centre: number = ray.x / p.near;
  // Own-arithmetic overflow check on near-plane slope divisions.
  if (
    upper <= lower ||
    Math.abs(upper) === Infinity ||
    Math.abs(lower) === Infinity ||
    Math.abs(centre) === Infinity
  )
    return null;
  return {
    rotation,
    inverse: AutoMovieGeometryQuaternion.inverse(rotation),
    upper,
    lower,
    centre,
  };
}
