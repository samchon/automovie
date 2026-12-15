import type {
  IAutoMovieIntent,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleError,
} from "@automovie/interface";

import type { ISchedulePlacementWalk } from "./ISchedulePlacementWalk";
import { listScheduleCueNames } from "./listScheduleCueNames";
import { refuseSchedulePlacement } from "./refuseSchedulePlacement";

/**
 * The instant an event names, the `index`-th of that name.
 *
 * @param of The anchor or track the events belong to.
 * @param events Its instants.
 * @param name The event.
 * @param index The occurrence, from 0.
 * @param by The intent that asks, for the error.
 * @returns Film seconds.
 */
export function readScheduleInstant(
  walk: ISchedulePlacementWalk,
  of: string,
  events: readonly IAutoMovieScheduleCue[],
  name: string,
  index: number,
  by: IAutoMovieIntent | undefined,
): IAutoMovieResult<number, IAutoMovieScheduleError, null> {
  let count: number = 0;
  const length: number = events.length;
  for (let i: number = 0; i < length; ++i) {
    if (!(i in events)) continue;
    const event: IAutoMovieScheduleCue = events[i]!;
    if (event.name !== name) continue;
    if (count === index) return { success: true, value: event.time };
    ++count;
  }
  if (count === 0) {
    const names: string[] = listScheduleCueNames(events);
    return refuseSchedulePlacement(
      walk.site!(),
      `${of} has no event ${name}; its events are ${names.join(", ") || "none"}`,
      {
        kind: "event",
        subject: by?.subject,
        capability: by?.capability,
        of,
        value: name,
        alternatives: names,
      },
    );
  }
  return refuseSchedulePlacement(
    walk.site!(),
    `${of} has ${count} ${name} events, so index ${index} names none (the first is 0)`,
    {
      kind: "index",
      subject: by?.subject,
      capability: by?.capability,
      of,
      value: index,
      alternatives: Array.from(
        { length: count },
        (_: unknown, i: number): string => String(i),
      ),
    },
  );
}
