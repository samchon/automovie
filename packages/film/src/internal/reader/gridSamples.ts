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
import { editInstant } from "./editInstant";

export function gridSamples(
  grid: IAutoMovieCompilerFilm.IGrid,
  interval: readonly [number, number],
  occurrence?: { readonly edit: IEdit; readonly span: ISpan },
): IFilmResult<readonly Pick<IAutoMovieCompilerFilm.ISample, "origin" | "filmSecond" | "productionSecond">[]> {
  const [start, end] = interval;
  if (!prepareFrameClock(grid.rate) || start >= end)
    return refuse("film.grid", "clock", ["grid"], grid, "A finite increasing interval and positive frame rate",
      "Invalid requested grid.", "Specify a valid origin and grid rate.");
  const origin: IRatio = exactSeconds(grid.origin);
  const a: IRatio = occurrence
    ? editInstant(occurrence.edit, start)
    : exactSeconds(start);
  const b: IRatio = occurrence
    ? editInstant(occurrence.edit, end)
    : exactSeconds(end);
  const output: IEdit | undefined = occurrence && grid.origin === 0 &&
    occurrence.edit.display.rate.numerator === grid.rate.numerator &&
    occurrence.edit.display.rate.denominator === grid.rate.denominator ? occurrence.edit : undefined;
  function at(i: number): IRatio {
    return output?.boundaries.get(i) ??
      addTime(origin, frameTime(i, grid.rate));
  }
  function index(time: IRatio): number | null {
    const delta: IRatio = subtractTime(time, origin);
    const rounded: number | null = delta.n < 0n
      ? 0
      : frameIndex(delta, grid.rate, "ceiling");
    if (rounded === null) return null;
    const target: number = displayTime(time);
    if (rounded > 0 && displayTime(at(rounded - 1)) >= target)
      return rounded -
      1;
    return displayTime(at(rounded)) < target ? rounded + 1 : rounded;
  }
  const first: number | null = index(a);
  const last: number | null = index(b);
  if (
    first === null ||
    last === null ||
    !Number.isSafeInteger(first) ||
    !Number.isSafeInteger(last)
  )
    return refuse("film.grid", "clock", ["interval"], interval, "Addressable sample indices",
      "Requested frame interval is too large.", "Choose a shorter interval.");
  const result: Pick<IAutoMovieCompilerFilm.ISample, "origin" | "filmSecond" | "productionSecond">[] = [];
  function emit(time: IRatio, at: number | null): void {
    result.push({
      filmSecond: occurrence
        ? displayTime(
            addTime(occurrence.span.origin, localTime(occurrence.span, time)),
          )
        : displayTime(time),
      productionSecond: occurrence ? displayTime(time) : null,
      origin: at === null ? { type: "start" } : { type: "frame", index: at },
    });
  }
  const limit: number = output ? Math.min(last, output.count) : last;
  const extra: boolean = first >= limit ||
    displayTime(at(first)) !== displayTime(a);
  if (limit - first + Number(extra) > 0xffffffff)
    return refuse("film.grid", "clock", ["interval"], interval, "Addressable samples including the opening",
      "Requested frame interval is too large.", "Choose a shorter interval.");
  if (extra) emit(a, null);
  for (let i: number = first; i < limit; ++i) emit(at(i), i);
  return { success: true, value: result };
}
