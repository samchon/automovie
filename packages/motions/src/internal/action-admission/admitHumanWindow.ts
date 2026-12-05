import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse a window that does not close after it opens, on its axis.
 */
export function admitHumanWindow(
  axis: string,
  value: string,
  start: number,
  end: number,
): void {
  if (!(end > start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      feasible: { kind: "range", minimum: start, maximum: null, unit: "s", open: "minimum" },
      reason: `the window closes at ${end} s, not after it opens at ${start} s`,
      fix: "close the window at an instant after the one that opens it",
    });
}
