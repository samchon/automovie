import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import type { IPreparedFrameClock } from "../production-clock/IPreparedFrameClock";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";

export function playback(
  clock: IAutoMovieCompilerFilm.ITransport,
  elapsed: number,
): ReturnType<IAutoMovieCompilerFilm["playback"]> {
  const [start, end] = clock.interval;
  const grid: IPreparedFrameClock | null = clock.grid && prepareFrameClock(clock.grid.rate);
  if (!(Number.isFinite(start) && Number.isFinite(end) && start < end &&
    Number.isFinite(end - start) && clock.second >= start && clock.second <= end &&
    (clock.placed === undefined || (clock.placed >= start && clock.placed <= clock.second)) &&
    clock.rate > 0 && Number.isFinite(clock.rate) && elapsed >= 0 && Number.isFinite(elapsed)) ||
    (clock.grid && (!grid || !Number.isFinite(clock.grid.origin))))
    return refuse("film.playback", "clock", ["clock"], clock, "A bounded clock with a positive rate",
      "The transport cannot advance on this interval.", "Check interval, cursor, grid and elapsed seconds.");
  const reached: number = clock.second + (clock.playing ? elapsed * clock.rate : 0);
  if (!Number.isFinite(reached))
    return refuse("film.playback", "clock", ["elapsedWallSeconds"], elapsed, "Finite transport time",
      "Scaled time overflowed.", "Use a shorter wall interval.");
  if (reached >= end && (clock.mode === "once" || !clock.playing))
    return { success: true, value: { next: { ...clock, second: end, playing: false }, second: end, side: "left" } };
  const wrapped: boolean = reached >= end;
  const cursor: number = wrapped ? start + (reached - start) % (end - start) : reached;
  const floor: number = wrapped ? start : clock.placed ?? clock.second;
  let second: number = cursor;
  if (grid && clock.grid) {
    const origin: number = clock.grid.origin;
    const index: number | null = grid.frames(Math.max(0, cursor - origin), "floor");
    if (index === null)
      return refuse("film.playback", "clock", ["grid"], clock.grid, "An addressable frame",
        "The cursor is too far from the grid origin.", "Move the origin closer to the interval.");
    // Compare displayed boundaries too. E.g. the binary64 value of 1.001
    // is below 24 * 1001 / 24000 but is also its published boundary.
    const next: number | null = grid.seconds(index + 1);
    second = origin > cursor ? floor : Math.max(floor, origin +
      (next !== null && origin + next <= cursor ? next : grid.seconds(index)!));
  }
  const next: IAutoMovieCompilerFilm.ITransport = grid ?
    { ...clock, second: cursor, placed: second } : { ...clock, second: cursor };
  return { success: true, value: { next, second } };
}
