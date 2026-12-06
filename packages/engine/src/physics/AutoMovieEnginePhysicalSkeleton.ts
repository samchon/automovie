import type {
  IAutoMovieMark,
  IAutoMovieMarkSkeleton,
} from "@automovie/interface";

import { preparePhysicalSkeletonMarks } from "../internal/physical-skeleton-marks/preparePhysicalSkeletonMarks";

/** Inspection marks for cached physical skeletons. */
export namespace AutoMovieEnginePhysicalSkeleton {
  /**
   * Prepare inspection marks of articulated bodies from a cached frame.
   *
   * One bone segment per joint, parent to child, and one joint point per
   * segment, for any rig. Kind and label `bone` are ochre `c8a24a` at
   * `<body>/<child>/bone`; `joint` pink `ff7eb6` at `<body>/<bone>/joint`;
   * both unanchored world metres. It throws naming the body and bone when a
   * segment is missing.
   *
   * ```ts
   * const mark = AutoMovieEnginePhysicalSkeleton.prepareMark(bodies);
   * const marks = mark(cache.at(t));
   * ```
   *
   * @param bodies Scene body ids with their profiles.
   * @param bodies Scene body ids with their profiles, whose joints and segments
   *   are drawn.
   * @returns From the cached state, each body's bone marks in joint order,
   *   then its joint marks in segment order.
   * @returns From the cached state at the drawn time, every body's bone marks in
   *   joint order, then its joint marks in segment order, body by body.
   */
  export function prepareMark(
    bodies: IAutoMovieMarkSkeleton.IProps["bodies"],
  ): (frame: IAutoMovieMarkSkeleton.IProps["frame"]) => IAutoMovieMark[] {
    return preparePhysicalSkeletonMarks(bodies);
  }
}
