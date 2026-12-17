import type {
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

import type { ISchedulePlacementWalk } from "./ISchedulePlacementWalk";
import { findScheduleAnchor } from "./findScheduleAnchor";
import { findScheduleTrack } from "./findScheduleTrack";

/**
 * Read the instants and default alignment time of a cue source.
 *
 * An anchored action uses its realized end, including the event at a cut.
 * A contact after that end falls back to the action's start. A cue track
 * supplies its named events and requires an explicit name for alignment.
 *
 * @param walk The current placement walk.
 * @param of The anchor or cue track id.
 * @returns The cue source, or undefined if it has no placed source.
 */
export function readScheduleAnchor(
  walk: ISchedulePlacementWalk,
  of: string,
): IAutoMovieResult<IAutoMovieScheduleWalk.IAnchorReading | undefined, IAutoMovieError.Mapper["schedule" | "motion"], null> {
  const entry: IAutoMovieScheduleEntry | undefined = findScheduleAnchor(
    walk,
    of,
  );
  if (entry === undefined) {
    const declared: readonly IAutoMovieScheduleCue[] | undefined = findScheduleTrack(
      walk,
      of,
    );
    if (declared !== undefined)
      return { success: true, value: { events: declared } };
    const computed: IAutoMovieResult<readonly IAutoMovieScheduleCue[] | undefined, IAutoMovieError.Mapper["schedule" | "motion"], null> =
      walk.read("instants", () => walk.laws.instants?.(of, walk.entries));
    if (!computed.success) return computed;
    return {
      success: true,
      value: computed.value === undefined
        ? undefined
        : { events: computed.value },
    };
  }
  const realized: IAutoMovieResult<number | undefined, IAutoMovieError.Mapper["schedule" | "motion"], null> =
    walk.read("realizedEnd", () => walk.laws.realizedEnd?.(entry));
  if (!realized.success) return realized;
  const end: number = realized.value ?? entry.end;
  const events: readonly IAutoMovieScheduleCue[] = (entry.events ?? []).filter(
    (event: IAutoMovieScheduleCue): boolean =>
      event.time >= entry.start && event.time <= end,
  );
  function named(name: string): boolean {
    return events.some((e: IAutoMovieScheduleCue): boolean => e.name === name);
  }
  const { contact, start }: IAutoMovieScheduleEntry = entry;
  return {
    success: true,
    value: {
      time: contact !== undefined && contact >= start && contact <= end
        ? contact
        : start,
      events: [
        ...(named("start") ? [] : [{ name: "start", time: entry.start }]),
        ...events,
        ...(named("end") ? [] : [{ name: "end", time: end }]),
      ],
    },
  };
}
