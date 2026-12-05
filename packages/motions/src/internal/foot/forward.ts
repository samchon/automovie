import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuses a window that does not run forward, on the instant that ends it.
 */
export function forward(instant: string, start: number, end: number): void {
  if (!(end > start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: instant,
      reason: `the window ends at ${end.toFixed(3)} s, not after its start at ${start.toFixed(3)} s`,
      fix: "end the window after its start",
    });
}
