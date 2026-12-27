import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedDuration,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";

/** Index each kind of evidence in its own order, once per report. */
export function prepareInstants(
  { staging, schedule, statementAt }: IMeasureContext,
  events: AutoMovieKinematicsStagingReporting.IProps["missedEvents"],
): (statement: number) => IInstant {
  const groups = new Map<number, IInstant>();
  const empty: IInstant = { durations: [], misses: [], events: [] };
  const owners: number[] = [];
  for (const duration of staging.durations) {
    const { statement } = duration;
    const owner = statement === null ? -1 : statementAt(statement);
    owners.push(owner);
    if (owner >= 0) group(owner).durations.push(duration);
  }
  for (const miss of schedule.missed) {
    const owner = owners[miss.duration];
    if (owner !== undefined && owner >= 0) group(owner).misses.push(miss);
  }
  if (events)
    for (const { statement, interval } of events)
      group(statement).events.push(interval);
  return (statement) => groups.get(statement) ?? empty;

  function group(statement: number): IInstant {
    let found = groups.get(statement);
    if (!found) {
      found = { durations: [], misses: [], events: [] };
      groups.set(statement, found);
    }
    return found;
  }
}

interface IInstant {
  readonly durations: IAutoMovieResolvedDuration[];
  readonly misses: IMeasureContext["schedule"]["missed"][number][];
  readonly events: IAutoMovieMotionInterval[];
}
