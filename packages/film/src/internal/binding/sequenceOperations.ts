import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { gather } from "../diagnostics/gather";
import { publish } from "../diagnostics/publish";
import { refuse } from "../diagnostics/refuse";
import { scheduleEdit } from "../edit-clock/scheduleEdit";
import { ProductionReader } from "../reader/ProductionReader";
import { playEvents } from "../reader/playEvents";
import { prepareProduction } from "../reader/prepareProduction";
import type { IStages } from "../staged/IStages";
import { prepareStages } from "../staged/prepareStages";
import { resolveAnchor } from "../take/resolveAnchor";
import type { IBoundEdit } from "./IBoundEdit";
import type { IFilmResult } from "./IFilmResult";
import { bindEdit } from "./bindEdit";
import type { filmQueries } from "./filmQueries";

export function sequenceOperations(
  request: IAutoMovieCompilerRequest, queries: ReturnType<typeof filmQueries>,
): Pick<IAutoMovieCompilerFilm, "layout" | "schedule" | "prepare" | "events" | "anchor"> {
  function local(
    input: IAutoMovieCompilerFilm.ISequence,
  ): IAutoMovieCompilerRequest {
    return typeof input !== "string" && input.type === "sequence"
      ? request.with(input)
      : request;
  }
  function bound(
    input: IAutoMovieCompilerFilm.ISequence,
    scope: IAutoMovieCompilerRequest,
    mode: "full" | "clock" | "events" = "full",
  ): IFilmResult<IBoundEdit, IBoundEdit | null> {
    if (typeof input === "string" || input.type !== "production")
      return bindEdit(scope, input, { mode });
    if (input instanceof ProductionReader)
      return conclude<IBoundEdit | null>(input.bound, input.preparationFindings);
    return refuse(
      "film.layout",
      "stale",
      ["production"],
      input.sequenceId,
      "A retained production reader",
      "Unrecognized production.",
      "Prepare the original sequence.",
    );
  }
  /** Ask something of an edit, and tell what is wrong with the edit before what is wrong with the answer. */
  function ask<Value>(
    input: IAutoMovieCompilerFilm.ISequence,
    scope: IAutoMovieCompilerRequest,
    answer: (value: IBoundEdit) => IFilmResult<Value, Value | null>,
    mode: "full" | "clock" | "events" = "full",
  ): IFilmResult<Value> {
    const found: IFindings = { errors: [], warnings: [] };
    const value: IBoundEdit | null = gather(found, bound(input, scope, mode));
    return publish<Value>(
      conclude<Value | null>(value && gather(found, answer(value)), found),
    );
  }
  return {
    prepare(input): ReturnType<IAutoMovieCompilerFilm["prepare"]> {
      if (input instanceof ProductionReader)
        return publish<ProductionReader>(
          conclude<ProductionReader | null>(input, input.preparationFindings),
        );
      const scope: IAutoMovieCompilerRequest = local(input);
      const checkRevision = scope.captureRevision?.();
      const found: IFindings = { errors: [], warnings: [] };
      const value: IBoundEdit | null = gather(found, bound(input, scope));
      return publish<ProductionReader>(value
        ? prepareProduction(scope, queries, value, found, checkRevision)
        : conclude<ProductionReader | null>(null, found));
    },
    layout: (input) => ask(input, local(input), ({ edit }) => ({ success: true, value: structuredClone(edit.display) }), "clock"),
    schedule: (input) =>
      input instanceof ProductionReader
        ? input.readSchedule()
        : ask(input, local(input), ({ edit }) => scheduleEdit(edit), "clock"),
    anchor: (input, second, side) => ask(input.type === "current" ?
      { type: "sequence-key", sequenceId: input.sequenceId, scope: input.scope ?? [] } : input.production, request,
    ({ edit }) => resolveAnchor(edit, input.type === "selection" ? input.entry : input.entryId, second, side), "clock"),
    events(input): ReturnType<IAutoMovieCompilerFilm["events"]> {
      if (input instanceof ProductionReader) return input.readEvents();
      const scope: IAutoMovieCompilerRequest = local(input);
      return ask<IAutoMovieCompilerFilm.IEvent[]>(input, scope, (
        { edit, bindings },
      ) => {
        const found: IFindings = { errors: [], warnings: [] };
        const events: IAutoMovieCompilerFilm.IEvent[] = [];
        const stages: IStages = prepareStages(scope);
        for (const span of edit.spans)
          if (span.entry.play)
            for (
              const event of
              gather(found, playEvents(scope, stages, edit, span, bindings.get(span.entry.entryId)!), span.index) ?? []
            )
              events.push(event);
        return conclude<IAutoMovieCompilerFilm.IEvent[] | null>(events.sort((
          a,
          b,
        ): number => a.productionSecond - b.productionSecond), found);
      }, "events");
    },
  };
}
