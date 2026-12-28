import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import { deliveryOperations } from "../delivery/deliveryOperations";
import { publish } from "../diagnostics/publish";
import { inspectFilm } from "../inspection/inspectFilm";
import type { IShotReader } from "../reader/IShotReader";
import { displayShot } from "../reader/displayShot";
import { standalone } from "../reader/standalone";
import { takeOperations } from "../take/takeOperations";
import { filmTransport } from "../transport/filmTransport";
import type { ICameraServices } from "./ICameraServices";
import type { IFilmResult } from "./IFilmResult";
import { filmQueries } from "./filmQueries";
import { sequenceOperations } from "./sequenceOperations";

export function installFilm(
  registry: IAutoMovieCompilerRegistry,
  clock: IAutoMovieFilmFrameClock,
  camera: ICameraServices,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerFilm {
  const queries: ReturnType<typeof filmQueries> = filmQueries(registry, camera);
  return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerFilm => {
    const sequences: ReturnType<typeof sequenceOperations> = sequenceOperations(
      request,
      queries,
    );
    function display(
      ...args: Parameters<IAutoMovieCompilerFilm["display"]>
    ): ReturnType<IAutoMovieCompilerFilm["display"]> {
      const ready: IFilmResult<IShotReader> = publish<IShotReader>(
        standalone(request, queries, ...args),
      );
      return ready.success
        ? { ...ready, value: displayShot(ready.value) }
        : ready;
    }
    return {
      // What reads its input alone is the same with a session and without one.
      ...filmTransport(),
      clock,
      display,
      ...sequences,
      ...takeOperations(request),
      ...deliveryOperations(clock),
      view(shot, filmSecond, grid): ReturnType<IAutoMovieCompilerFilm["view"]> {
        const prepared: ReturnType<typeof display> = display(shot, grid);
        if (!prepared.success) return prepared;
        const view: ReturnType<IAutoMovieCompilerFilm["view"]> = prepared.value.read(
          filmSecond,
        );
        const warnings: NonNullable<typeof view.warnings> = [
          ...(prepared.warnings ?? []),
          ...(view.warnings ?? []),
        ];
        return warnings.length ? { ...view, warnings } : view;
      },
      inspect(check): ReturnType<IAutoMovieCompilerFilm["inspect"]> {
        return inspectFilm(request, queries, sequences.prepare, check);
      },
    };
  };
}
