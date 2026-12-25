import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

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
  const own: IAutoMovieMotionInterval[] = [];
  for (let i: number = 0; i < rolling.layers.length; ++i) {
    const layer = rolling.layers[i]!;
    if (layer.body !== body) continue;
    for (let j: number = 0; j < layer.leads.length; ++j) {
      const lead = layer.leads[j]!;
      if (
        freedom === "root"
          ? lead.shifts || lead.turns
          : lead.coordinates.includes(freedom)
      )
        own.push(lead.interval);
    }
  }
  if (own.length === 0) return [];
  const ends: number[] = [];
  for (let i: number = 0; i < own.length; ++i) {
    const second: number = own[i]!.end;
    let covered: boolean = false;
    for (let j: number = 0; j < own.length; ++j) {
      const { start, end } = own[j]!;
      if (start <= second && second < end) {
        covered = true;
        break;
      }
    }
    if (!covered) ends.push(second);
  }
  if (rates.length === 0) return ends;
  const runs: ITimed["rates"] = rates
    .filter((one) => one.body === body && one.coordinate === freedom)
    .sort((a, b) => a.interval.start - b.interval.start);
  for (const { interval: { start, end } } of runs)
    if (start < end && ends.includes(start) && !ends.includes(end))
      ends.push(end);
  return ends;
}
