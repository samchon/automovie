import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/**
 * Roll back holds and takeovers in the part of an action removed by a cut.
 * Parameter person: The performer whose action was cut.
 * Parameter entry: The cut action's schedule index.
 * Parameter end: The inclusive film second where that action now ends.
 */
export function cutHolds(
  person: IAutoMovieMotionHumanSegment.IPerson,
  entry: number,
  end: number,
): void {
  let next: number = 0;
  for (const held of person.holds) {
    if (held.source?.entry === entry && held.start > end + 1e-9) continue;
    if (held.end > end + 1e-9 && held.takenBy === entry) {
      held.end = Infinity;
      held.riding = undefined;
      held.takenBy = undefined;
    }
    person.holds[next++] = held;
  }
  person.holds.length = next;
}
