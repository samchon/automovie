import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

/** Compare open numeric spans or exact pairs of named endpoints. */
export function humanCutWindowsOverlap(
  a: IAutoMovieMotionHumanInterruptRow.IWindow,
  b: IAutoMovieMotionHumanInterruptRow.IWindow,
): boolean {
  if (
    typeof a.start === "number" &&
    typeof a.end === "number" &&
    typeof b.start === "number" &&
    typeof b.end === "number"
  )
    return Math.max(a.start, b.start) < Math.min(a.end, b.end);
  return a.start === b.start && a.end === b.end;
}
