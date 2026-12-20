import {
  AutoMovieGeometryConvexHullOperations,
  AutoMovieGeometryPolynomialRootsOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanoidSurfaceRayExit } from "./IHumanoidSurfaceRayExit";
import { SURFACE_BOUNDARY } from "./SURFACE_BOUNDARY";
import { prepareHumanoidSurfaceSphereExit } from "./prepareHumanoidSurfaceSphereExit";

const buildPhysicalHullFaces = AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces;
const quadraticRoots = AutoMovieGeometryPolynomialRootsOperations.quadraticRoots;
const inverseQuaternion = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;
const dot = AutoMovieGeometryVector3.dot;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

export function prepareHumanoidSurfaceRayExit(
  frame: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
  preparedHull?: IAutoMoviePhysicalHullFaces.IHull,
): IHumanoidSurfaceRayExit {
  const parentPosition: IAutoMovieVector3 = frame.position;
  const centre: IAutoMovieVector3 = rotateVector(
    frame.rotation,
    shape.transform.position,
  );
  centre.x = parentPosition.x + centre.x;
  centre.y = parentPosition.y + centre.y;
  centre.z = parentPosition.z + centre.z;
  if (shape.kind === "sphere")
    return prepareHumanoidSurfaceSphereExit(centre, shape.radius);
  const rotation: IAutoMovieQuaternion = multiply(
    frame.rotation,
    shape.transform.rotation,
  );
  if (shape.kind === "capsule") {
    const axis: IAutoMovieVector3 = rotateVector(rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
    const halfAxis: IAutoMovieVector3 = scale(axis, shape.halfLength);
    const a: IAutoMovieVector3 = subtract(centre, halfAxis);
    const b: IAutoMovieVector3 = add(centre, halfAxis);
    const exitA: IHumanoidSurfaceRayExit = prepareHumanoidSurfaceSphereExit(
      a,
      shape.radius,
    );
    const exitB: IHumanoidSurfaceRayExit = prepareHumanoidSurfaceSphereExit(
      b,
      shape.radius,
    );
    return (origin: IAutoMovieVector3, d: IAutoMovieVector3): number => {
      let far: number = Math.max(exitA(origin, d), exitB(origin, d));

      // The cylinder: the ray's component across the axis meets the radius.
      const oc: IAutoMovieVector3 = subtract(origin, a);
      const dp: IAutoMovieVector3 = subtract(d, scale(axis, dot(d, axis)));
      const op: IAutoMovieVector3 = subtract(oc, scale(axis, dot(oc, axis)));
      const qa: number = dot(dp, dp);
      if (qa > 1e-12) {
        const roots: readonly number[] = quadraticRoots(
          qa,
          2 * dot(op, dp),
          dot(op, op) - shape.radius * shape.radius,
        );
        if (roots.length > 0) {
          const t: number = Math.max(...roots);
          const along: number = dot(add(oc, scale(d, t)), axis);
          if (along >= 0 && along <= 2 * shape.halfLength)
            far = Math.max(far, t);
        }
      }
      return far;
    };
  }
  const inverse: IAutoMovieQuaternion =
    inverseQuaternion(rotation);
  const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] | undefined =
    shape.kind === "hull"
      ? (preparedHull ?? shape.hull ?? buildPhysicalHullFaces(shape.points, false))
          .faces
      : undefined;
  return (origin: IAutoMovieVector3, d: IAutoMovieVector3): number => {
    const o: IAutoMovieVector3 = rotateVector(inverse, {
      x: origin.x - centre.x,
      y: origin.y - centre.y,
      z: origin.z - centre.z,
    });
    const dir: IAutoMovieVector3 = rotateVector(inverse, d);
    let near: number = -Infinity;
    let far: number = Infinity;
    if (shape.kind === "hull") {
      // Clip the ray against every face plane: it enters through the planes
      // it runs against and leaves through the ones it runs with.
      const ox: number = o.x;
      const oy: number = o.y;
      const oz: number = o.z;
      const dx: number = dir.x;
      const dy: number = dir.y;
      const dz: number = dir.z;
      const faceList: readonly IAutoMoviePhysicalHullFaces.IFace[] = faces!;
      for (let fi: number = 0; fi < faceList.length; ++fi) {
        const face: IAutoMoviePhysicalHullFaces.IFace = faceList[fi]!;
        const n: IAutoMovieVector3 = face.normal;
        const speed: number = n.x * dx + n.y * dy + n.z * dz;
        const height: number = n.x * ox + n.y * oy + n.z * oz - face.offset;
        if (Math.abs(speed) < 1e-12) {
          if (height > SURFACE_BOUNDARY) return -Infinity;
          continue;
        }
        if (speed < 0) near = Math.max(near, -height / speed);
        else far = Math.min(far, -height / speed);
      }
      return near <= far ? far : -Infinity;
    }
    if (shape.kind !== "box") {
      shape satisfies never;
      throw new Error("Unknown physical shape kind");
    }
    for (const k of ["x", "y", "z"] as const) {
      const h: number = shape.halfExtents[k];
      if (Math.abs(dir[k]) < 1e-12) {
        if (Math.abs(o[k]) > h + SURFACE_BOUNDARY) return -Infinity;
        continue;
      }
      const t1: number = (-h - o[k]) / dir[k];
      const t2: number = (h - o[k]) / dir[k];
      near = Math.max(near, Math.min(t1, t2));
      far = Math.min(far, Math.max(t1, t2));
    }
    return near <= far ? far : -Infinity;
  };
}
