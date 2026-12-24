import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";

/**
 * Whether a shape has an inside, by its own sizes.
 *
 * Its bounds cannot tell: a sheet that stands askew fills a box, and so does a
 * capsule of negative radius that is long enough.
 */
export function enclosesVolume(shape: IAutoMoviePhysicalShape): boolean {
  if (shape.kind === "sphere") return shape.radius > 0;
  if (shape.kind === "capsule")
    return shape.radius > 0 &&
    shape.halfLength >= 0;
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    return x > 0 && y > 0 && z > 0;
  }
  if (shape.kind === "hull")
    return readPhysicalShapeHull(shape).faces.length >
    0;
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}
