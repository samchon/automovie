import type {
  IAutoMovieCompilerFilm,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import { publish } from "../diagnostics/publish";
import { refuse } from "../diagnostics/refuse";
import { viewKeypoints } from "../inspection/viewKeypoints";
import { ProductionReader } from "../reader/ProductionReader";
import { filmTransport } from "./filmTransport";

function unrecognizedProduction(
  production: IAutoMovieProductionReader,
): ReturnType<typeof refuse> {
  return refuse(
    "film.layout",
    "stale",
    ["production"],
    production.sequenceId,
    "A retained production reader",
    "Unrecognized production.",
    "Prepare the original sequence.",
  );
}

function readProductionSchedule(
  production: IAutoMovieProductionReader,
): ReturnType<IAutoMovieCompilerFilm["schedule"]> {
  if (production instanceof ProductionReader)
    return production.readSchedule();
  return publish<IAutoMovieCompilerFilm.ISchedule>(
    unrecognizedProduction(production),
  );
}

function readProductionEvents(
  production: IAutoMovieProductionReader,
): ReturnType<IAutoMovieCompilerFilm["events"]> {
  if (production instanceof ProductionReader)
    return production.readEvents();
  return publish<readonly IAutoMovieCompilerFilm.IEvent[]>(
    unrecognizedProduction(production),
  );
}

const STATELESS_FILM: ReturnType<typeof filmTransport> & {
  readonly viewKeypoints: typeof viewKeypoints;
  readonly schedule: (
    production: IAutoMovieProductionReader,
  ) => ReturnType<IAutoMovieCompilerFilm["schedule"]>;
  readonly events: (
    production: IAutoMovieProductionReader,
  ) => ReturnType<IAutoMovieCompilerFilm["events"]>;
} = Object.freeze({
  ...filmTransport(),
  viewKeypoints,
  schedule: readProductionSchedule,
  events: readProductionEvents,
});

/**
 * Full stateless film surface including retained-production `schedule` and
 * `events`, suitable for `AutoMovieCompiler.statelessFilm()` and render callers
 * that never open a compiler session.
 */
export function statelessFilm(): typeof STATELESS_FILM {
  return STATELESS_FILM;
}
