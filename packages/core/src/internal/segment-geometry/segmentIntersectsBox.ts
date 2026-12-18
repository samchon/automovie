import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAxisAlignedBounds } from "./IAxisAlignedBounds";
import type { IAxisAlignedClipPolicy } from "./IAxisAlignedClipPolicy";
import { clipAxisAlignedInterval } from "./clipAxisAlignedInterval";

const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];

const POLICY: IAxisAlignedClipPolicy = {
  vector: "endpoint",
  limit: 1,
  parallelTolerance: 0,
  parallelEquality: true,
  acceptsTouch: true,
};

/** Inclusive segment/box slab test: merely touching a face is an intersection. */
export function segmentIntersectsBox(
  start: IAutoMovieVector3,
  end: IAutoMovieVector3,
  box: IAxisAlignedBounds<keyof IAutoMovieVector3>,
): boolean {
  return clipAxisAlignedInterval(AXES, start, end, box, POLICY) !== null;
}
