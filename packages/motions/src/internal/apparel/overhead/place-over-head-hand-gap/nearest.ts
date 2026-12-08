import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BOUND_ROUNDING } from "./BOUND_ROUNDING";
import type { IShapeReading } from "./IShapeReading";

/**
 * Prepared witnesses are read in the frame of the loop or the wrist.
 */
export function nearest(
  points: readonly IAutoMovieVector3[],
  frame: IAutoMovieRigidTransform,
  distances: readonly IShapeReading[],
): number {
  let result: number = Infinity;
  const place = AutoMovieEngineRigidTransform.preparePoint(frame);
  for (const point of points) {
    const at: IAutoMovieVector3 = place(point);
    for (const { min, max, distance } of distances) {
      // Godot culls shape casts with world boxes before solving contacts. Here
      // the largest signed face distance bounds the shape's signed distance,
      // even inside its box. Keep the exact query near every tie.
      const lower: number = Math.max(
        min.x - at.x,
        at.x - max.x,
        min.y - at.y,
        at.y - max.y,
        min.z - at.z,
        at.z - max.z,
      );
      if (lower > result + Math.abs(result) * BOUND_ROUNDING) continue;
      result = Math.min(result, distance(at, at));
    }
  }
  return result;
}
