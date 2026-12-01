import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse a window that does not close after it opens, on its axis.
 */
export function admitHumanWindow(
  axis: string,
  value: string,
  from: number,
  to: number,
): void {
  if (!(to > from))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      feasible: { kind: "range", minimum: from, maximum: null, unit: "s", open: "minimum" },
      reason: `the window closes at ${to} s, not after it opens at ${from} s`,
      fix: "close the window at an instant after the one that opens it",
    });
}
