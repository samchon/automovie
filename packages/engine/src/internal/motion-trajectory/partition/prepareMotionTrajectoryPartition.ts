import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

/**
 * Own the exact time partition reused by integrations over one unchanged
 * physical history. A new interval follows the controller's actual proposal; a
 * rejected interval is bisected down to the controller's proposed reduction.
 * Subsequent trials replay those same numeric endpoints and still perform every
 * local and dense physical error check. No state, rate or admitted error is
 * reused.
 * Parameter t0: The finite first second.
 * Parameter t1: The finite last second, after t0.
 * Returns: The partition, with no interval yet.
 * For an invalid interval or a lookup outside its owned span.
 */
export function prepareMotionTrajectoryPartition(
  t0: number,
  t1: number,
): IAutoMovieMotionTrajectoryPartition.IPartition {
  if (t1 <= t0)
    throw new Error("A reusable trajectory partition needs a forward interval");
  return { start: t0, end: t1, leaves: [] };
}
