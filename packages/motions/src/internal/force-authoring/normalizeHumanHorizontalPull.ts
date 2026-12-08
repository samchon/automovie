import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A pull's direction on the floor, unit; refused with no horizontal part.
 */
export function normalizeHumanHorizontalPull(direction: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(direction.x, direction.z);
  if (length <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "direction",
      value: `${direction.x} ${direction.y} ${direction.z}`,
      reason: "a pull through grips draws its partner along the floor",
      fix: "give a direction with a horizontal part",
    });
  return { x: direction.x / length, y: 0, z: direction.z / length };
}
