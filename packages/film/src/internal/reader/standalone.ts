import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { bindShot } from "../binding/bindShot";
import { compileScenes } from "../binding/compileScenes";
import type { filmQueries } from "../binding/filmQueries";
import { readShot } from "../binding/readShot";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { gather } from "../diagnostics/gather";
import { displayTime } from "../edit-clock/displayTime";
import { prepareStages } from "../staged/prepareStages";
import type { IShotReader } from "./IShotReader";
import { gridSamples } from "./gridSamples";
import { prepareShot } from "./prepareShot";

export function standalone(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  input: Parameters<IAutoMovieCompilerFilm["display"]>[0],
  grid?: IAutoMovieCompilerFilm.IGrid,
  check?: IAutoMovieCompilerFilm.ICheck,
): IFilmResult<IShotReader, IShotReader | null> {
  const local: IAutoMovieCompilerRequest = typeof input !== "string" && input.type === "shot"
    ? request.with(input)
    : request;
  const found: IFindings = { errors: [], warnings: [] };
  const read: ReturnType<typeof readShot> = readShot(local, input);
  const needsReport: boolean = check?.check === "accuracy";
  const [scene]: ReturnType<typeof compileScenes> = compileScenes(
    local,
    [read.value],
    [needsReport ? "full" : "clock"],
  );
  const bound: IBinding | null = gather(found, bindShot(read, scene!));
  if (!bound) return conclude<IShotReader | null>(null, found);
  const { range, shot } = bound;
  const interval: readonly [number, number] = [
    displayTime(range.start),
    displayTime(range.end),
  ];
  const samples: number[] = [];
  if (shot.clearance.type === "push" && grid)
    for (const frame of gather(found, gridSamples(grid, interval)) ??
      [])
      samples.push(frame.filmSecond);
  return conclude<IShotReader | null>(
    gather(
      found,
      prepareShot(
        local,
        prepareStages(local, queries.populationModel?.bind(undefined, local)),
        queries,
        bound,
        samples,
        interval,
        !check,
      ),
    ),
    found,
  );
}
