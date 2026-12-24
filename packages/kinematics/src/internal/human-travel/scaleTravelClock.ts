import type {
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { ITravelClock } from "./ITravelClock";

/** Scale a planned travel clock (single or multi-span) to fit an exact window duration. */
export function scaleTravelClock(
  plan: ITravelClock,
  seconds: number,
  allowAccelerate = false,
): IAutoMovieResult<ITravelClock, Registry.IRelative<string>, null> {
  const source = plan.spans ?? [plan];
  if (!Number.isFinite(seconds) || !(seconds > 0) ||
      (!allowAccelerate &&
        seconds < plan.seconds &&
        !source.every((s) => s.turn)))
    return motionFailure("motion.travel", "timing", seconds, "a window covering the measured step sequence",
      "The requested interval would accelerate the measured gait beyond its planned cadence.");
  if (plan.seconds === seconds) return { success: true, value: plan };
  // Preserve the measured distribution of turns and contacts along the path.
  // Form each shared boundary once and assign the final endpoint exactly.
  const steps: ITravelClock["footfalls"][number][] = [];
  const spans: ITravelClock[] = [];
  let elapsed = 0, start = 0;
  for (const span of source) {
    elapsed += span.seconds;
    const end = elapsed === plan.seconds
      ? seconds
      : seconds * (elapsed / plan.seconds);
    const duration = end - start;
    const footfalls = span.footfalls.map((step) => {
      const { leaveFraction, timeFraction, ...base } = step;
      const leave = leaveFraction ? duration * leaveFraction[0] / leaveFraction[1] : duration * (step.leave / span.seconds);
      const time = step.time === span.seconds ? duration
        : timeFraction ? duration * timeFraction[0] / timeFraction[1] : duration * (step.time / span.seconds);
      // Fractions belong to the local span, whose origin differs from the enclosing path.
      if (source.length > 1)
        steps.push({ ...base, leave: start + leave, time: time === duration ? end : start + time });
      return { ...step, leave, time };
    });
    if (
      !footfalls.every((step) => step.leave < step.time && 3 / (step.time - step.leave) <= Number.MAX_VALUE)
    )
      return motionFailure("motion.travel", "timing", seconds, "distinct swing boundaries",
        "The placed window cannot resolve the individual footfalls.");
    spans.push({
      ...span,
      footfalls,
      seconds: duration,
      period: duration * (span.period / span.seconds),
    });
    start = end;
  }
  return {
    success: true,
    value: spans.length === 1
      ? spans[0]!
      : { ...spans[0]!, seconds, exit: plan.exit, spans, footfalls: steps },
  };
}
