import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { incomingInstants } from "./incomingInstants";

/** Sample the held prop twice inside the final incoming phase before its release. */
export function incomingFrames(
  row: Reader.IAction,
  prop: string,
  time: number,
  reader: Reader,
): IAutoMovieResult<{ start: number; mid: number; first: Frame; middle: Frame }, IAutoMovieCompilerFinding, null> {
  let since = reader.interval.start;
  for (const cue of row.instants)
    if (cue.filmSecond < time) since = Math.max(since, cue.filmSecond);
  for (const grip of reader.custody)
    if (grip.prop === prop && grip.interval.end === time) since = Math.max(since, grip.interval.start);
  const instants = incomingInstants(since, time, reader.interval.start);
  if (!instants) return motionFailure("motion.flight", "timing", time, "an incoming launcher interval",
    "The release clock cannot resolve three incoming positions.");
  const { start, mid } = instants;
  const first = reader.prop(prop, { filmSecond: start }), middle = reader.prop(prop, { filmSecond: mid });
  if (!first.success || !middle.success)
    return motionFailure("motion.flight", "reference", prop, "continuous launcher custody",
      "The launcher's incoming velocity cannot be observed.");
  return { success: true, value: { start, mid, first: first.value, middle: middle.value } };
}
