import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import type { IPreparedFrameClock } from "../production-clock/IPreparedFrameClock";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";

/**
 * Validate a transport clock and prepare its rational frame clock once so
 * repeated playback advances reuse the prepared grid without rebuilding it per
 * display frame.
 */
export function preparePlayback(
  clock: IAutoMovieCompilerFilm.ITransport,
): (
  elapsed: number,
  cursor?: Pick<IAutoMovieCompilerFilm.ITransport, "second" | "placed" | "playing" | "rate" | "mode">,
) => ReturnType<IAutoMovieCompilerFilm["playback"]> {
  const [start, end] = clock.interval;
  const grid: IPreparedFrameClock | null = clock.grid &&
    prepareFrameClock(clock.grid.rate);
  const span: number = end - start;
  const baseValid: boolean =
    start < end &&
    span < Infinity &&
    (!clock.grid || grid !== null);

  return (
    elapsed: number,
    override?: Pick<
      IAutoMovieCompilerFilm.ITransport,
      "second" | "placed" | "playing" | "rate" | "mode"
    >,
  ): ReturnType<IAutoMovieCompilerFilm["playback"]> => {
    const active: IAutoMovieCompilerFilm.ITransport = override
      ? { ...clock, ...override }
      : clock;
    if (
      !baseValid ||
      active.second < start ||
      active.second > end ||
      (active.placed !== undefined &&
        (active.placed < start || active.placed > active.second)) ||
      active.rate <= 0 ||
      elapsed < 0
    )
      return refuse(
        "film.playback",
        "clock",
        ["clock"],
        active,
        "A bounded clock with a positive rate",
        "The transport cannot advance on this interval.",
        "Check interval, cursor, grid and elapsed seconds.",
      );
    const reached: number =
      active.second + (active.playing ? elapsed * active.rate : 0);
    // Detect overflow of the scaled transport advance.
    if (Math.abs(reached) === Infinity)
      return refuse(
        "film.playback",
        "clock",
        ["elapsedWallSeconds"],
        elapsed,
        "Finite transport time",
        "Scaled time overflowed.",
        "Use a shorter wall interval.",
      );
    if (reached >= end && (active.mode === "once" || !active.playing))
      return {
        success: true,
        value: {
          next: { ...active, second: end, playing: false },
          second: end,
          wrapped: false,
          side: "left",
        },
      };
    const wrapped: boolean = reached >= end;
    const cursor: number = wrapped
      ? start + ((reached - start) % span)
      : reached;
    const floor: number = wrapped ? start : (active.placed ?? active.second);
    let second: number = cursor;
    if (grid && active.grid) {
      const origin: number = active.grid.origin;
      const index: number | null = grid.frames(
        Math.max(0, cursor - origin),
        "floor",
      );
      if (index === null)
        return refuse(
          "film.playback",
          "clock",
          ["grid"],
          active.grid,
          "An addressable frame",
          "The cursor is too far from the grid origin.",
          "Move the origin closer to the interval.",
        );
      // Compare displayed boundaries too. E.g. the binary64 value of 1.001
      // is below 24 * 1001 / 24000 but is also its published boundary.
      const next: number | null = grid.seconds(index + 1);
      second =
        origin > cursor
          ? floor
          : Math.max(
              floor,
              origin +
                (next !== null && origin + next <= cursor
                  ? next
                  : grid.seconds(index)!),
            );
    }
    const next: IAutoMovieCompilerFilm.ITransport = grid
      ? { ...active, second: cursor, placed: second }
      : { ...active, second: cursor };
    return { success: true, value: { next, second, wrapped } };
  };
}

/** Validate a transport clock without advancing it or allocating a next state. */
export function validateTransportClock(
  clock: IAutoMovieCompilerFilm.ITransport,
): ReturnType<typeof refuse> | null {
  const [start, end] = clock.interval;
  const grid: IPreparedFrameClock | null = clock.grid &&
    prepareFrameClock(clock.grid.rate);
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

export function playback(
  clock: IAutoMovieCompilerFilm.ITransport,
  elapsed: number,
): ReturnType<IAutoMovieCompilerFilm["playback"]> {
  return preparePlayback(clock)(elapsed);
}
