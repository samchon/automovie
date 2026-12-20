import type { IAutoMovieCompilerFilm, IAutoMovieCompilerRequest, IAutoMovieProductionReader } from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import { scheduleEdit } from "../edit-clock/scheduleEdit";
import { ProductionReader } from "../reader/ProductionReader";
import { playEvents } from "../reader/playEvents";
import { prepareProduction } from "../reader/prepareProduction";
import { resolveAnchor } from "../take/resolveAnchor";
import type { IBoundEdit } from "./IBoundEdit";
import type { IFilmResult } from "./IFilmResult";
import { bindEdit } from "./bindEdit";
import type { filmQueries } from "./filmQueries";

export function sequenceOperations(
  request: IAutoMovieCompilerRequest, queries: ReturnType<typeof filmQueries>,
): Pick<IAutoMovieCompilerFilm, "layout" | "schedule" | "prepare" | "events" | "anchor"> {
  function local(input: IAutoMovieCompilerFilm.ISequence): IAutoMovieCompilerRequest {
    return typeof input !== "string" && input.type === "sequence" ? request.with(input) : request;
  }
  function bound(input: IAutoMovieCompilerFilm.ISequence, scope: IAutoMovieCompilerRequest): IFilmResult<IBoundEdit> {
    if (typeof input === "string" || input.type !== "production") return bindEdit(scope, input);
    if (input instanceof ProductionReader) return { success: true, value: input.bound };
    return refuse("film.layout", "stale", ["production"], input.sequenceId,
      "A retained production reader", "Unrecognized production.", "Prepare the original sequence.");
  }
  function prepare(input: IAutoMovieCompilerFilm.ISequence): IFilmResult<IAutoMovieProductionReader> {
    if (input instanceof ProductionReader) return { success: true, value: input };
    const scope: IAutoMovieCompilerRequest = local(input);
    const selected: IFilmResult<IBoundEdit> = bound(input, scope);
    return selected.success ? prepareProduction(scope, queries, selected.value) : selected;
  }
  return {
    prepare,
    layout(input): ReturnType<IAutoMovieCompilerFilm["layout"]> {
      const result: IFilmResult<IBoundEdit> = bound(input, local(input));
      return result.success ? { success: true, value: structuredClone(result.value.edit.display) } : result;
    },
    schedule(input): ReturnType<IAutoMovieCompilerFilm["schedule"]> {
      const result: IFilmResult<IBoundEdit> = bound(input, local(input));
      return result.success ? scheduleEdit(result.value.edit) : result;
    },
    anchor(input, second, side): ReturnType<IAutoMovieCompilerFilm["anchor"]> {
      const result: IFilmResult<IBoundEdit> = bound(input.type === "current" ?
        { type: "sequence-key", sequenceId: input.sequenceId, scope: input.scope ?? [] } : input.production, request);
      return result.success ? resolveAnchor(result.value.edit, input.type === "selection" ? input.entry : input.entryId,
        second, side) : result;
    },
    events(input): ReturnType<IAutoMovieCompilerFilm["events"]> {
      if (input instanceof ProductionReader) return { success: true, value: structuredClone(input.events) };
      const scope: IAutoMovieCompilerRequest = local(input);
      const result: IFilmResult<IBoundEdit> = bound(input, scope);
      if (!result.success) return result;
      for (const binding of result.value.bindings.values())
        if (binding.shot.events?.some((event): boolean => !!event.predicates?.length)) {
          const prepared: ReturnType<typeof prepareProduction> = prepareProduction(scope, queries, result.value);
          return prepared.success ? { success: true, value: structuredClone(prepared.value.events) } : prepared;
        }
      const events: IAutoMovieCompilerFilm.IEvent[] = [];
      for (const span of result.value.edit.spans) {
        if (!span.entry.play) continue;
        const projected: ReturnType<typeof playEvents> = playEvents(scope.motion, result.value.edit,
          span, result.value.bindings.get(span.entry.entryId)!);
        if (!projected.success) return projected;
        for (const event of projected.value) events.push(event);
      }
      return { success: true, value: events.sort((a: IAutoMovieCompilerFilm.IEvent, b: IAutoMovieCompilerFilm.IEvent): number =>
        a.productionSecond - b.productionSecond) };
    },
  };
}
