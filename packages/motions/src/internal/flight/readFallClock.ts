import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Read the placement window before laying out its trajectory and keys. */
export function readFallClock<Instant extends string>(
  window: IAutoMovieMotionHumanFlight.IFallWindow<Instant>,
  start: number,
): IAutoMovieMotionInterval {
  const end: number = window.phases.time(window.end);
  AutoMovieMotionHumanRefusal.Bound.above("end", end, start, "s");
  return { start, end };
}
