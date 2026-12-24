import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/** Sample the held prop twice inside the final incoming phase before its release. */
export function incomingFrames(
  row: Reader.IAction,
  prop: string,
  time: number,
  reader: Reader,
): IAutoMovieResult<{ start: number; mid: number; first: Frame; middle: Frame }, IAutoMovieCompilerFinding, null> {
  // A one-sided quadratic has truncation O(h^2) and rounding O(epsilon/h).
  // Balance these at a cube-root step, confined to the final incoming phase.
  let since = reader.interval.start;
  for (const cue of row.instants)
    if (cue.filmSecond < time) since = Math.max(since, cue.filmSecond);
  for (const grip of reader.custody)
    if (grip.prop === prop && grip.interval.end === time)
      since = Math.max(since, grip.interval.start);
  const h = Math.min(
    (time - since) / 2,
    Math.cbrt(Number.EPSILON) * Math.max(1, time - since),
  );
  const start = time - 2 * h, mid = time - h;
  if (start < reader.interval.start || start >= mid || mid >= time)
    return motionFailure("motion.flight", "timing", time, "an incoming launcher interval",
      "The release clock cannot resolve three incoming positions.");
  const first = reader.prop(prop, { filmSecond: start }), middle = reader.prop(prop, { filmSecond: mid });
  if (!first.success || !middle.success)
    return motionFailure("motion.flight", "reference", prop, "continuous launcher custody",
      "The launcher's incoming velocity cannot be observed.");
  return {
    success: true,
    value: { start, mid, first: first.value, middle: middle.value },
  };
}
