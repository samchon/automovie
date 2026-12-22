import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IPerformanceTiming } from "../performance/IPerformanceTiming";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";

/**
 * Show the instants of a meeting where the played launch puts them.
 *
 * Every name that an action gives to its meeting moves with it. The action still
 * ends where it was placed, so its give takes up the difference.
 */
export function moveMeetings(
  { actions, events, humans }: Pick<IPerformanceTiming, "actions" | "events" | "humans">,
  meetings: IPreparedFlights["meetings"],
): Pick<IPerformanceTiming, "actions" | "events"> {
  const moved = (humans ?? []).flatMap(({ row, intercept }) => {
    const to: number | undefined = intercept && meetings?.get(intercept);
    return !intercept || to === undefined || to === intercept.clock.caught ? [] : [{ row, from: intercept.clock.caught, to }];
  });
  if (!moved.length) return { actions, events };
  const order = (a: Reader.IAnchor, b: Reader.IAnchor): number => a.filmSecond - b.filmSecond;
  function find(performer: string, action: string) {
    return moved.find(({ row }) => row.performer === performer && row.action === action);
  }
  return {
    actions: actions.map((action) => {
      const meeting = find(action.performer, action.action);
      if (!meeting || meeting.row.entry !== action.entry) return action;
      const { from, to } = meeting;
      const move = <T extends Reader.IAnchor>(rows: readonly T[]): T[] =>
        rows.map((item) => item.filmSecond === from ? { ...item, filmSecond: to } : item).sort(order);
      return { ...action, decisive: action.decisive === from ? to : action.decisive,
        instants: move(action.instants), events: move(action.events) };
    }),
    events: events.map((event) => {
      const meeting = find(event.performer, event.anchor);
      return meeting?.from === event.filmSecond ? { ...event, filmSecond: meeting.to } : event;
    }).sort(order),
  };
}
