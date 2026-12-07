import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/**
 * Sum solid collider volumes in cubic metres. Overlaps contribute once per
 * collider.
 */
export function hydrodynamicsVolume(segment: IAutoMoviePhysicalSegment): number {
  let sum: number = 0;
  for (const shape of segment.shapes) {
    if (shape.kind === "sphere")
      sum += AutoMovieEnginePhysics.primitiveVolume({
        type: "sphere",
        radius: shape.radius,
      });
    else if (shape.kind === "capsule")
      sum += AutoMovieEnginePhysics.primitiveVolume({
        type: "capsule",
        radius: shape.radius,
        height: 2 * shape.halfLength,
      });
    else if (shape.kind === "box")
      sum += AutoMovieEnginePhysics.primitiveVolume({
        type: "box",
        width: 2 * shape.halfExtents.x,
        height: 2 * shape.halfExtents.y,
        depth: 2 * shape.halfExtents.z,
      });
    else
      sum += AutoMovieEnginePhysics.hullFacesMass(
        AutoMovieEnginePhysics.physicalShapeHull(shape),
      ).volume;
  }
  return sum;
}
