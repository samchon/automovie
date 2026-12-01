import { IAutoMovieVector3 } from "@automovie/interface";
import type { IAutoMovieEvaluateCameraClearanceBox } from "@automovie/interface";
import { clipAxisAlignedInterval } from "../../math/internal/clipAxisAlignedInterval";

/*
 * Inclusive segment/box slab test. Equality is collision: a camera body that
 * merely touches a wall or support has no physical clearance.
 */
export function segmentIntersectsBox(
  start: IAutoMovieVector3,
  end: IAutoMovieVector3,
  box: IAutoMovieEvaluateCameraClearanceBox,
): boolean {
  return (
    clipAxisAlignedInterval(["x", "y", "z"], start, end, box, {
      vector: "endpoint",
      limit: 1,
      parallelTolerance: 0,
      parallelEquality: true,
      acceptsTouch: true,
    }) !== null
  );
}
