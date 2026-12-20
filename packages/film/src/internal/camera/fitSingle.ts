import { AutoMovieGeometryBinary64Operations, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieResolvedCamera, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlacement } from "./IPlacement";
import { aimRotation } from "./aimRotation";

// Godot 7c97c297793c camera_3d.cpp:410–431,565–588. The vertical
// size gives one distance only when the measured sites share a depth.
export function fitSingle(
  input: NonNullable<IPlacement["group"]>,
  goal: NonNullable<NonNullable<IPlacement["group"]>["single"]>,
): IAutoMovieResolvedCamera | null {
  const { points, projection: p } = input;
  const { point, bearing, top, bottom } = goal;
  if (points.length < 2 || !(top >= 0 && bottom <= 1 && top < bottom &&
    point.x >= 0 && point.x <= 1 && point.y === (top + bottom) / 2)) return null;
  const ray: IAutoMovieVector3 = {
    x: p.left + point.x * (p.right - p.left),
    y: p.top - point.y * (p.top - p.bottom),
    z: -p.near,
  };
  const origin: IAutoMovieResolvedCamera = {
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const rotation: IAutoMovieQuaternion | null = aimRotation(origin,
    AutoMovieGeometryVector3.scale(bearing, -1), ray, { x: 0, y: 1, z: 0 });
  if (!rotation) return null;
  const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(rotation);
  const base: IAutoMovieVector3 = points[0]!;
  // At the principal point the declared bearing is the exact plane normal.
  // Else use the camera axis, as in axialDepth. Compare world dot products
  // before rounding either the subtraction or the local rotation.
  const axis: IAutoMovieVector3 = ray.x === 0 && ray.y === 0 ? bearing :
    AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  if (![axis.x, axis.y, axis.z].every(Number.isFinite)) return null;
  let left: number = 0;
  let right: number = 0;
  let high: number = 0;
  let low: number = 0;
  for (const site of points) {
    if (![site.x, site.y, site.z].every(Number.isFinite)) return null;
    if (site !== base && AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      [axis.x, site.x], [axis.y, site.y], [axis.z, site.z],
      [-axis.x, base.x], [-axis.y, base.y], [-axis.z, base.z],
    ]) !== 0) return null;
    const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(inverse,
      AutoMovieGeometryVector3.subtract(site, base));
    left = Math.min(left, local.x);
    right = Math.max(right, local.x);
    low = Math.min(low, local.y);
    high = Math.max(high, local.y);
  }
  const scale: number = (high - low) / ((bottom - top) * (p.top - p.bottom));
  const depth: number = p.near * scale;
  if (!(depth >= p.near && depth <= p.far)) return null;
  const local: IAutoMovieVector3 = {
    x: left / 2 + right / 2 - ray.x * scale,
    y: low / 2 + high / 2 - ray.y * scale,
    z: depth,
  };
  const position: IAutoMovieVector3 = AutoMovieGeometryVector3.add(base,
    AutoMovieGeometryQuaternion.rotateVector(rotation, local));
  return [position.x, position.y, position.z].every(Number.isFinite) ? { position, rotation } : null;
}
