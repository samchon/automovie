import type {
  IAutoMovieIntent,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

import { findPlacedIntent } from "./findPlacedIntent";

/**
 * Prepare where a sequence goes on after a part placed at an instant: from the later
 * of the cursor and the part's end, unless the part starts inside the action
 * of its own subject that set the cursor. That action is cut where the part
 * starts (the laws' cancel tables say whether it may be), so what follows
 * starts from the part's end, not from the cut action's uncut one.
 * @param walk The walk.
 * @param first The part's leading intent.
 * @returns The reader of where the sequence goes on, film seconds.
 */
export function prepareScheduleResume(
  walk: IAutoMovieScheduleWalk.IWalk,
  first: IAutoMovieIntent | undefined,
): (start: number, before: number, end: number) => number {
  return (start: number, before: number, end: number): number => {
    if (before === 0 || first === undefined || end > start)
      return Math.max(start, end);
    // A law's demand may place another part's entries among the part's own
    // (`IAutoMovieScheduleContext.demand`), so the part is found by its intent.
    const placed: IAutoMovieScheduleEntry | undefined =
      findPlacedIntent(walk.entries, before, first);
    if (placed !== undefined && placed.start < start)
      for (let i: number = 0; i < before; ++i) {
        const entry: IAutoMovieScheduleEntry = walk.entries[i]!;
        if (
          entry.subject === first.subject &&
          entry.end === start &&
          entry.start <= placed.start
        )
          return end;
      }
    return Math.max(start, end);
  };
}
