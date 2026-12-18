import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieSchedule,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/**
 * The schedule without the actions shown only as a refused attempt. An entry
 * that such an action would have cut runs to its own end.
 *
 * @param state The placed film.
 * @returns The schedule of what is performed.
 */
export function readRealizedSchedule(
  state: Pick<IHumanPerformanceState, "people" | "schedule">,
): IAutoMovieSchedule {
  const attempted: ReadonlySet<number> = new Set<number>(
    state.people.flatMap(
      ({
        segments,
        overlays,
      }: IAutoMovieMotionHumanSegment.IPerson): number[] =>
        [...segments, ...overlays].flatMap(
          (action: IAutoMovieMotionHumanSegment): number[] =>
            action.attempted === true ? [action.entry] : [],
        ),
    ),
  );
  if (attempted.size === 0) return state.schedule;
  return {
    ...state.schedule,
    entries: state.schedule.entries.flatMap(
      (entry: IAutoMovieScheduleEntry): IAutoMovieScheduleEntry[] => {
        if (attempted.has(entry.index)) return [];
        if (
          entry.interruptedBy === undefined ||
          !attempted.has(entry.interruptedBy)
        )
          return [entry];
        const { interruptedBy: _interruptedBy, ...placed } = entry;
        return [placed];
      },
    ),
  };
}
