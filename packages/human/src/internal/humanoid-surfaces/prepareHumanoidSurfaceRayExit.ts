import {
  AutoMovieGeometryConvexHullOperations,
  AutoMovieGeometryPhysicalShapeRay,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySurfaceLineOperations,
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
const inverseQuaternion = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;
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
  const rotation: IAutoMovieQuaternion = multiply(
    frame.rotation,
    shape.transform.rotation,
  );
  if (shape.kind === "sphere") {
    const admitted = prepareHumanoidSurfaceSphereExit(centre, shape.radius);
    if (!(shape.radius > 0)) return admitted;
    // A sphere has no oriented axes. Keep its placed centre, including
    // the same rounding as the signed boundary query on a forward miss.
    const surface = AutoMovieGeometryPhysicalShapeRay.prepareSurface([{
      ...shape, transform: { position: centre, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }]);
    return (origin, d) => surface.read(origin, d)?.distance ?? admitted(origin, d);
  }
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
    const placed = { ...shape, transform: { position: centre, rotation } };
    const surface = shape.radius > 0 && shape.halfLength >= 0
      ? AutoMovieGeometryPhysicalShapeRay.prepareSurface([placed]) : undefined;
    let line: ReturnType<typeof AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine> | undefined;
    return (origin: IAutoMovieVector3, d: IAutoMovieVector3): number => {
      // Geometry's forward exit includes the finite side, even on a
      // nearly axial ray. A miss can still have a signed exit just behind
      // the station. Keep the two cap allowances independent of the side.
      let far = surface?.read(origin, d)?.distance;
      if (far === undefined) {
        line ??= AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine(placed);
        if (!line.success) throw new Error("Missing capsule surface.", { cause: line.errors });
        far = line.value.crossings(origin, d, -Infinity).at(-1)?.distance ?? -Infinity;
      }
      return Math.max(far, exitA(origin, d), exitB(origin, d));
    };
  }
  const inverse: IAutoMovieQuaternion =
    inverseQuaternion(rotation);
  const hull = shape.kind === "hull"
    ? preparedHull ?? shape.hull ?? buildPhysicalHullFaces(shape.points, false)
    : undefined;
  const faces = hull?.faces;
  const transform = { position: centre, rotation };
  // These stations use the actual face planes of a supplied hull.
  // A curved proxy for the hull would be a different surface.
  const surface = shape.kind === "hull"
    ? hull?.faces.length && !shape.affineCapsule
      ? AutoMovieGeometryPhysicalShapeRay.prepareSurface([{ ...shape, hull, transform }]) : undefined
    : shape.halfExtents.x > 0 && shape.halfExtents.y > 0 && shape.halfExtents.z > 0
      ? AutoMovieGeometryPhysicalShapeRay.prepareSurface([{ ...shape, transform }]) : undefined;
  return (origin: IAutoMovieVector3, d: IAutoMovieVector3): number => {
    const dir: IAutoMovieVector3 = rotateVector(inverse, d);
    // The parallel-plane admission below deliberately ignores small
    // nonzero speeds. Such a plane can shorten even a positive exact hit.
    if (surface && (faces
      ? faces.every(({ normal: n }) => Math.abs(n.x * dir.x + n.y * dir.y + n.z * dir.z) >= PARALLEL)
      : Math.abs(dir.x) >= PARALLEL && Math.abs(dir.y) >= PARALLEL && Math.abs(dir.z) >= PARALLEL)) {
      const hit = surface.read(origin, d);
      if (hit) return hit.distance;
    }
    const o: IAutoMovieVector3 = rotateVector(inverse, {
      x: origin.x - centre.x,
      y: origin.y - centre.y,
      z: origin.z - centre.z,
    });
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
        if (Math.abs(speed) < PARALLEL) {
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
      if (Math.abs(dir[k]) < PARALLEL) {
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

/** Absolute normal component below which the station runs along a face. */
const PARALLEL = 1e-12;
