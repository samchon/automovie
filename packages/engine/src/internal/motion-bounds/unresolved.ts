import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolveContactEvents,
} from "@automovie/interface";

import type { Result } from "./Result";

export function unresolved(
  window: IAutoMovieMotionInterval,
  reason: IAutoMovieResolveContactEvents.IContinuousIssue["reason"],
): Result {
  return {
    success: false,
    type: "unresolved",
    issues: [{ pair: 0, window: { ...window }, reason }],
  };
}
