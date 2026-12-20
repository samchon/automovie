import { AutoMovieGeometryBinary64Operations, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieResolvedCamera, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlacement } from "./IPlacement";
import { aimRotation } from "./aimRotation";

// Godot 7c97c297793c scene/3d/camera_3d.cpp:410–431 and
// tests/scene/test_camera_3d.cpp:345–367 give the ray through the target.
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
  function sameDepth(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return a === b || AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      [axis.x, a.x], [axis.y, a.y], [axis.z, a.z],
      [-axis.x, b.x], [-axis.y, b.y], [-axis.z, b.z],
    ]) === 0;
  }

  // Gaffer 1ed7cca1bb0f src/GafferScene/FramingConstraint.cpp:265–332,503–562.
  // The authored edges define two planes. Translate each to its limiting
  // joint, then intersect them without changing the lens or clip distances.
  const height: number = p.top - p.bottom;
  const upper: number = (p.top - top * height) / p.near;
  const lower: number = (p.top - bottom * height) / p.near;
  const centre: number = ray.x / p.near;
  if (!(upper > lower)) return null;
  const offsets: number[] = [];
  const depths: number[] = [];
  let left: number = 0;
  let right: number = 0;
  let high: number = 0;
  let low: number = 0;
  for (const [i, site] of points.entries()) {
    if (![site.x, site.y, site.z].every(Number.isFinite)) return null;
    const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(inverse,
      AutoMovieGeometryVector3.subtract(site, base));
    const z: number = sameDepth(site, base) ? 0 : local.z;
    const offset: number = local.x + centre * z;
    if (!Number.isFinite(offset)) return null;
    offsets.push(offset);
    depths.push(z);
    if (offset < offsets[left]! || (offset === offsets[left] && z > depths[left]!)) left = i;
    if (offset > offsets[right]! || (offset === offsets[right] && z > depths[right]!)) right = i;
    low = Math.min(low, local.y + lower * z);
    high = Math.max(high, local.y + upper * z);
  }
  const depth: number = (high - low) / (upper - lower);
  // Gaffer python/GafferSceneTest/FramingConstraintTest.py:250–352.
  // Equal lateral margins in metres need not center the picture. Require
  // co-depth horizontal supports and check closer sites against their rays.
  if (!sameDepth(points[left]!, points[right]!)) return null;
  const mid: number = offsets[left]! / 2 + offsets[right]! / 2;
  const half: number = offsets[right]! / 2 - offsets[left]! / 2;
  const support: number = depth - depths[left]!;
  if (!(support >= p.near && support <= p.far)) return null;
  for (const [i, z] of depths.entries()) {
    const distance: number = depth - z;
    if (!(distance >= p.near && distance <= p.far)) return null;
    if (distance < support && AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      [Math.abs(offsets[i]! - mid), support], [-half, distance],
    ]) === 1) return null;
  }
  const local: IAutoMovieVector3 = {
    x: mid - centre * depth,
    y: high - upper * depth,
    z: depth,
  };
  const position: IAutoMovieVector3 = AutoMovieGeometryVector3.add(base,
    AutoMovieGeometryQuaternion.rotateVector(rotation, local));
  return [position.x, position.y, position.z].every(Number.isFinite) ? { position, rotation } : null;
}
