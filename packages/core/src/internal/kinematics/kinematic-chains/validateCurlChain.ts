import { AutoMovieGeometryConvexHullOperations } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

const readPhysicalShapeHull = AutoMovieGeometryConvexHullOperations.readPhysicalShapeHull;

/** Refuse a shape whose dimensions cannot give a distance. */
export function validateCurlChain(shape: IAutoMoviePhysicalShape): void {
  let ok: boolean;
  if (shape.kind === "sphere") ok = shape.radius > 0;
  else if (shape.kind === "capsule")
    ok = shape.radius > 0 && shape.halfLength >= 0;
  else if (shape.kind === "box")
    ok =
      shape.halfExtents.x > 0 &&
      shape.halfExtents.y > 0 &&
      shape.halfExtents.z > 0;
  else if (shape.kind === "hull")
    ok = readPhysicalShapeHull(shape).faces.length >= 4;
  else {
    shape satisfies never;
    ok = false;
  }
  if (!ok)
    throw new Error(`A collider ${shape.id} has non-positive dimensions`);
}
