import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameIndex } from "../edit-clock/frameIndex";
import { frameTime } from "../edit-clock/frameTime";
import { localTime } from "../edit-clock/localTime";
import { subtractTime } from "../edit-clock/subtractTime";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";

export function gridSamples(
  grid: IAutoMovieCompilerFilm.IGrid,
  interval: readonly [number, number],
  occurrence?: { readonly edit: IEdit; readonly span: ISpan },
): IFilmResult<readonly Pick<IAutoMovieCompilerFilm.ISample, "origin" | "filmSecond" | "productionSecond">[]> {
  const [start, end] = interval;
  if (!prepareFrameClock(grid.rate) || !Number.isFinite(grid.origin) ||
    !(Number.isFinite(start) && Number.isFinite(end) && start < end))
    return refuse("film.grid", "clock", ["grid"], grid, "A finite increasing interval and positive frame rate",
      "Invalid requested grid.", "Specify a valid origin and grid rate.");
  const origin: IRatio = exactSeconds(grid.origin);
  const a: IRatio = occurrence && start === occurrence.span.entry.activeStart ?
    occurrence.span.activeStart : exactSeconds(start);
  const b: IRatio = occurrence && end === occurrence.span.entry.activeEnd ?
    occurrence.span.activeEnd : exactSeconds(end);
  function index(time: IRatio): number | null {
    const delta: IRatio = subtractTime(time, origin);
    return delta.n < 0n ? 0 : frameIndex(delta, grid.rate, "ceiling");
  }
  const first: number | null = index(a);
  const last: number | null = index(b);
  if (first === null || last === null || last - first >= 0xffffffff)
    return refuse("film.grid", "clock", ["interval"], interval, "Addressable sample indices",
      "Requested frame interval is too large.", "Choose a shorter interval.");
  const result: Pick<IAutoMovieCompilerFilm.ISample, "origin" | "filmSecond" | "productionSecond">[] = [];
  function emit(time: IRatio, at: number | null): void {
    result.push({
      filmSecond: occurrence ? displayTime(addTime(occurrence.span.origin, localTime(occurrence.span, time))) : displayTime(time),
      productionSecond: occurrence ? displayTime(time) : null,
      origin: at === null ? { type: "start" } : { type: "frame", index: at },
    });
  }
  const limit: number = occurrence ? Math.min(last, occurrence.edit.count) : last;
  if (first >= limit || subtractTime(addTime(origin, frameTime(first, grid.rate)), a).n !== 0n) emit(a, null);
  for (let i: number = first; i < limit; ++i) emit(addTime(origin, frameTime(i, grid.rate)), i);
  return { success: true, value: result };
}
