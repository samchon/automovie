import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { uniteRollingWindows } from "./uniteRollingWindows";

/**
 * The seconds at which a freedom is no longer led by any touch that rolls.
 *
 * Until then its way follows from the rolling. From there on another way can lead it. Where one
 * touch goes over into the next one it is led on, so no such second lies there.
 *
 * A stated rate says how fast a coordinate goes on and not from which value. So one that runs on right
 * behind the last touch still stands on what has rolled, and the end of that run counts as well.
 */
export function rollingEnds(
  { rolling, rates }: Pick<ITimed, "rolling" | "rates">,
  body: number,
  freedom: "root" | number,
): readonly number[] {
  if (rolling.layers.length === 0) return [];
  // Touching leads share a single end. The longer written interval also
  // contains coasting, so its end cannot stand for the release.
  let windows: readonly IAutoMovieMotionInterval[];
  if (freedom !== "root" && rolling.index) {
    windows = rolling.index.leads.get(body)?.get(freedom) ?? [];
  } else {
    const own: IAutoMovieMotionInterval[] = [];
    for (const layer of rolling.layers) {
      if (layer.body !== body) continue;
      for (const lead of layer.leads)
        if (freedom === "root" ? lead.shifts || lead.turns : lead.coordinates.includes(freedom))
          own.push(lead.interval);
    }
    if (own.length > 1) uniteRollingWindows(own, true);
    windows = own;
  }
  const ends = windows.map(({ end }) => end);
  if (!ends.length || rates.length === 0 || freedom === "root") return ends;
  const runs: ITimed["rates"] = rates
    .filter((one) => one.body === body && one.coordinate === freedom)
    .sort((a, b) => a.interval.start - b.interval.start);
  const reached = new Set(ends);
  for (const { interval: { start, end } } of runs)
    if (start < end && reached.has(start) && !reached.has(end)) {
      ends.push(end);
      reached.add(end);
    }
  return ends;
}
