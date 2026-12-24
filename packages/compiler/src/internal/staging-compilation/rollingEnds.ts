import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "./ITimed";

/**
 * The seconds at which a freedom is no longer led by any touch that rolls.
 *
 * Until then its way follows from the rolling. From there on another way can lead it. Where one
 * touch goes over into the next one it is led on, so no such second lies there.
 */
export function rollingEnds({ rolling }: Pick<ITimed, "rolling">, body: number, freedom: "root" | number): readonly number[] {
  const own: readonly IAutoMovieMotionInterval[] = rolling.layers
    .filter((layer) => layer.body === body)
    .flatMap(({ leads }) => leads)
    .filter(({ shifts, turns, coordinates }) => (freedom === "root" ? shifts || turns : coordinates.includes(freedom)))
    .map(({ interval }) => interval);
  return own.map(({ end }) => end).filter((second) => !own.some(({ start, end }) => start <= second && second < end));
}
