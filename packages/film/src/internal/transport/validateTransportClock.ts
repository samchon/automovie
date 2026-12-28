import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import type { IPreparedFrameClock } from "../production-clock/IPreparedFrameClock";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";

/** Validate a transport clock without advancing it or allocating a next state. */
export function validateTransportClock(
  clock: IAutoMovieCompilerFilm.ITransport,
): ReturnType<typeof refuse> | null {
  const [start, end] = clock.interval;
  const grid: IPreparedFrameClock | null =
    clock.grid && prepareFrameClock(clock.grid.rate);
  const span: number = end - start;
  if (
    start >= end ||
    span === Infinity ||
    clock.second < start ||
    clock.second > end ||
    (clock.placed !== undefined &&
      (clock.placed < start || clock.placed > clock.second)) ||
    clock.rate <= 0 ||
    (clock.grid && !grid)
  )
    return refuse(
      "film.playback",
      "clock",
      ["clock"],
      clock,
      "A bounded clock with a positive rate",
      "The transport cannot advance on this interval.",
      "Check interval, cursor, grid and elapsed seconds.",
    );
  if (grid && clock.grid) {
    const index: number | null = grid.frames(
      Math.max(0, clock.second - clock.grid.origin),
      "floor",
    );
    if (index === null)
      return refuse(
        "film.playback",
        "clock",
        ["grid"],
        clock.grid,
        "An addressable frame",
        "The cursor is too far from the grid origin.",
        "Move the origin closer to the interval.",
      );
  }
  return null;
}
