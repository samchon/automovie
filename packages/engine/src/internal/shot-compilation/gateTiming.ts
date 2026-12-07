import {
  IAutoMovieActionCall,
  type IAutoMovieEnginePerformShotGateContext,
} from "@automovie/interface";

import { describeInvalidValue } from "../validation-diagnostics/describeInvalidValue";

/**
 * Check an action's start, duration, span and repeat against the shot.
 */
export function gateTiming(
  context: IAutoMovieEnginePerformShotGateContext,
  action: IAutoMovieActionCall,
  path: string,
): void {
  const duration: number = context.performance.duration;
  if (action.start < 0 || action.start > duration)
    context.out.push(
      "range",
      `${path}.start`,
      `action start must be within [0, ${duration}] (the shot), but was ${describeInvalidValue(action.start)}`,
      action.start,
    );
  if (action.duration === "auto") {
    // An "auto" duration fills to the shot end, so an action starting exactly
    // there has no span, and a zero-span coupling bakes duplicate key times
    // that throw when sampled. A later start is already a start violation.
    if (action.start === duration)
      context.out.push(
        "range",
        `${path}.duration`,
        `an "auto" duration leaves no span when the action starts at the shot end (${duration}s), start earlier`,
        action.duration,
      );
  } else {
    if (action.duration <= 0)
      context.out.push(
        "range",
        `${path}.duration`,
        `action duration must be > 0 seconds or "auto", but was ${describeInvalidValue(action.duration)}`,
        action.duration,
      );
    if (action.start + action.duration > duration)
      context.out.push(
        "range",
        `${path}.duration`,
        `action span [${describeInvalidValue(action.start)}, ${action.start + action.duration}] must lie inside the shot [0, ${duration}]`,
        action.duration,
      );
  }
  if (
    action.repeat !== undefined &&
    (!Number.isInteger(action.repeat) || action.repeat < 1)
  )
    context.out.push(
      "range",
      `${path}.repeat`,
      `action repeat must be a positive integer when present, but was ${describeInvalidValue(action.repeat)}`,
      action.repeat,
    );
}
