import type { IAutoMoviePhysicalSegment } from "@automovie/interface";
import { AutoMovieEnginePhysics } from "../../../physics/AutoMovieEnginePhysics";

/**
 * A segment's volume from its colliders, summed in closed form.
 * Parameter segment: The profile's segment.
 * Returns: Cubic metres.
 */
export function volume(segment: IAutoMoviePhysicalSegment): number {
  let sum: number = 0;
  for (const shape of segment.shapes) {
    if (shape.kind === "sphere") sum += (4 / 3) * Math.PI * shape.radius ** 3;
    else if (shape.kind === "capsule")
      sum +=
        Math.PI * shape.radius ** 2 * 2 * shape.halfLength +
        (4 / 3) * Math.PI * shape.radius ** 3;
    else if (shape.kind === "box")
      sum +=
        8 * shape.halfExtents.x * shape.halfExtents.y * shape.halfExtents.z;
    else sum += AutoMovieEnginePhysics.hullFacesMass(AutoMovieEnginePhysics.physicalShapeHull(shape)).volume;
  }
  return sum;
}
