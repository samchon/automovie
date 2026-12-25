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
  const own: readonly IAutoMovieMotionInterval[] = rolling.layers
    .filter((layer) => layer.body === body)
    .flatMap(({ leads }) => leads)
    .filter(({ shifts, turns, coordinates }) => (freedom === "root" ? shifts || turns : coordinates.includes(freedom)))
    .map(({ interval }) => interval);
  const ends: number[] = own.map(({ end }) => end).filter(
    (second) => !own.some(({ start, end }) => start <= second && second < end),
  );
  const runs: ITimed["rates"] = rates
    .filter((one) => one.body === body && one.coordinate === freedom)
    .sort((a, b) => a.interval.start - b.interval.start);
  for (const { interval: { start, end } } of runs)
    if (
    start < end &&
    ends.includes(start) &&
    !ends.includes(end)
  )
    ends.push(end);
  return ends;
}
