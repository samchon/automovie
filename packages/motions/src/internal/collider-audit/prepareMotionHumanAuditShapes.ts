import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliderBound } from "../collider-placement/bounds/HumanColliderBound";
import type { IHumanAuditPreparedShapes } from "./IHumanAuditPreparedShapes";
import type { IHumanAuditProbeBall } from "./IHumanAuditProbeBall";
import { prepareHumanAuditShapeDistance } from "./prepareHumanAuditShapeDistance";

const PREPARED_SHAPES: WeakMap<
  readonly IAutoMoviePhysicalShape[],
  IHumanAuditPreparedShapes
> = new WeakMap();

/**
 * Prepare and cache bounding spheres, hull face planes, and non-hull distance
 * readers for a collider segment's shape array.
 */
export function prepareMotionHumanAuditShapes(
  shapes: readonly IAutoMoviePhysicalShape[],
): IHumanAuditPreparedShapes {
  const cached: IHumanAuditPreparedShapes | undefined =
    PREPARED_SHAPES.get(shapes);
  if (cached !== undefined) return cached;
  const count: number = shapes.length;
  const balls: IHumanAuditProbeBall[] = new Array<IHumanAuditProbeBall>(count);
  const inverses: (IAutoMovieQuaternion | undefined)[] = new Array<
    IAutoMovieQuaternion | undefined
  >(count);
  const hulls: (readonly IAutoMoviePhysicalHullFaces.IFace[] | undefined)[] =
    new Array<readonly IAutoMoviePhysicalHullFaces.IFace[] | undefined>(count);
  const localHulls: (Float64Array | undefined)[] = new Array<
    Float64Array | undefined
  >(count);
  const bounds: Float64Array = new Float64Array(count * 6);
  const distances: (AutoMovieEnginePhysics.SegmentDistance | undefined)[] =
    new Array<AutoMovieEnginePhysics.SegmentDistance | undefined>(count);
  let allHulls: boolean = true;
  const eps: number = 1e-9;
  for (let s: number = 0; s < count; ++s) {
    const shape: IAutoMoviePhysicalShape = shapes[s]!;
    const ball: IAutoMovieMotionHumanColliders.IBall =
      HumanColliderBound(shape);
    const squared: number = ball.radius * ball.radius;
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shape.transform.position,
      AutoMovieEngineQuaternion.rotateVector(
        shape.transform.rotation,
        ball.centre,
      ),
    );
    balls[s] = {
      centre,
      radius: ball.radius,
      outsideSquared:
        squared >= 2 ** -1000 &&
        squared <= 2 ** 1000 &&
        Math.sqrt(squared) >= ball.radius
          ? squared
          : Infinity,
    };
    const b: number = s * 6;
    if (shape.kind === "hull") {
      const rot: IAutoMovieQuaternion = shape.transform.rotation;
      const pos: IAutoMovieVector3 = shape.transform.position;
      inverses[s] = AutoMovieEngineQuaternion.inverse(rot);
      const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] =
        AutoMovieEnginePhysics.physicalShapeHull(shape).faces;
      hulls[s] = faces;
      const packed: Float64Array = new Float64Array(faces.length * 4);
      for (let f: number = 0; f < faces.length; ++f) {
        const face: IAutoMoviePhysicalHullFaces.IFace = faces[f]!;
        const n: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          rot,
          face.normal,
        );
        const o: number = f * 4;
        packed[o] = n.x;
        packed[o + 1] = n.y;
        packed[o + 2] = n.z;
        packed[o + 3] =
          face.offset + n.x * pos.x + n.y * pos.y + n.z * pos.z;
      }
      localHulls[s] = packed;
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      for (let v: number = 0; v < shape.points.length; ++v) {
        const rotated: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(rot, shape.points[v]!);
        const vx: number = pos.x + rotated.x;
        const vy: number = pos.y + rotated.y;
        const vz: number = pos.z + rotated.z;
        if (vx < minX) minX = vx;
        if (vy < minY) minY = vy;
        if (vz < minZ) minZ = vz;
        if (vx > maxX) maxX = vx;
        if (vy > maxY) maxY = vy;
        if (vz > maxZ) maxZ = vz;
      }
      bounds[b] = minX - eps;
      bounds[b + 1] = minY - eps;
      bounds[b + 2] = minZ - eps;
      bounds[b + 3] = maxX + eps;
      bounds[b + 4] = maxY + eps;
      bounds[b + 5] = maxZ + eps;
      distances[s] = undefined;
    } else {
      allHulls = false;
      inverses[s] = undefined;
      hulls[s] = undefined;
      localHulls[s] = undefined;
      const r: number = ball.radius + eps;
      bounds[b] = centre.x - r;
      bounds[b + 1] = centre.y - r;
      bounds[b + 2] = centre.z - r;
      bounds[b + 3] = centre.x + r;
      bounds[b + 4] = centre.y + r;
      bounds[b + 5] = centre.z + r;
      distances[s] = prepareHumanAuditShapeDistance(shape);
    }
  }
  const prepared: IHumanAuditPreparedShapes = {
    shapes,
    balls,
    inverses,
    hulls,
    localHulls,
    bounds,
    distances,
    allHulls,
  };
  PREPARED_SHAPES.set(shapes, prepared);
  return prepared;
}
