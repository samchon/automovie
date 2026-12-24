import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/** Validate caller projection demand independently of the cached performance solve. */
export function validateDemand(
  performers: readonly string[],
  timingInterval: IAutoMovieMotionInterval,
  demand: Reader.IRequest,
): IAutoMovieResult<readonly string[], IAutoMovieCompilerFinding, null> {
  const interval: IAutoMovieMotionInterval = demand.interval ?? timingInterval;
  if (
    interval.start < timingInterval.start ||
    interval.end > timingInterval.end ||
    interval.end < interval.start
  )
    return motionFailure("motion.window", "range", null,
      "an interval covered by the performance", "The requested interval is outside playback.");
  const ids: readonly string[] = demand.performers ?? performers;
  for (const id of ids)
    if (!performers.includes(id))
      return motionFailure("motion.prepare", "reference", id, "a declared performer",
        "A requested performer is absent.");
  const selected = new Set(ids);
  for (const id of [
    ...(demand.display ?? []),
    ...(demand.shapes ?? []),
    ...(demand.mass ?? []),
    ...(demand.keypoints ?? []),
    ...(demand.polygon ?? []),
    ...(demand.measures ?? []).map((measure) => measure.subject),
    ...(demand.frames ?? []).map((frame) => frame.performer),
  ]) {
    if (!selected.has(id))
      return motionFailure("motion.prepare", "reference", id,
        "a selected performer", "The requested projection belongs to another performer.");
  }
  return { success: true, value: ids };
}
