import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionError,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";

/** Read the placement window before laying out its trajectory and keys. */
export function readFallClock<Instant extends string>(
  window: IAutoMovieMotionHumanFlight.IFallWindow<Instant>,
  start: number,
): IAutoMovieResult<IAutoMovieMotionInterval, IAutoMovieMotionError, null> {
  const end: number = window.phases.time(window.end);
  const admitted = admitHumanNumericRange("end", end, {
    kind: "range", minimum: start, maximum: null, open: "minimum", unit: "s",
  });
  return admitted.success ? { success: true, value: { start, end } } : admitted;
}
