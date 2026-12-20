import type { IAutoMovieCompilerFilm, IAutoMovieCompilerRequest } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { bindShot } from "../binding/bindShot";
import type { filmQueries } from "../binding/filmQueries";
import { displayTime } from "../edit-clock/displayTime";
import type { IShotReader } from "./IShotReader";
import { gridSamples } from "./gridSamples";
import { prepareShot } from "./prepareShot";

export function standalone(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  input: Parameters<IAutoMovieCompilerFilm["display"]>[0],
  grid?: IAutoMovieCompilerFilm.IGrid,
  check?: IAutoMovieCompilerFilm.ICheck,
): IFilmResult<IShotReader> {
  const local: IAutoMovieCompilerRequest = typeof input !== "string" && input.type === "shot" ? request.with(input) : request;
  const bound: IFilmResult<IBinding> = bindShot(local, input);
  if (!bound.success) return bound;
  const range: IBinding["range"] = bound.value.range;
  const interval: readonly [number, number] = [displayTime(range.start), displayTime(range.end)];
  const samples: number[] = [];
  if (bound.value.shot.clearance.type === "push" && grid) {
    const frames: ReturnType<typeof gridSamples> = gridSamples(grid, interval);
    if (!frames.success) return frames;
    for (const frame of frames.value) samples.push(frame.filmSecond);
  }
  return prepareShot(local, queries, bound.value, samples, interval, !check || check.representation === "display",
    false, !check || check.check === "visibility" || check.check === "clearance");
}
