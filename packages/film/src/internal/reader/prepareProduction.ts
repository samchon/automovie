import type { IAutoMovieCompilerFilm, IAutoMovieCompilerRequest, IAutoMovieProductionReader } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IBoundEdit } from "../binding/IBoundEdit";
import type { IFilmResult } from "../binding/IFilmResult";
import type { filmQueries } from "../binding/filmQueries";
import { refuse } from "../diagnostics/refuse";
import { playFailure } from "../diagnostics/playFailure";
import type { ISpan } from "../edit-clock/ISpan";
import type { IShotReader } from "./IShotReader";
import { ProductionReader } from "./ProductionReader";
import { continuity } from "./continuity";
import { filmInterval } from "./filmInterval";
import { isDeclaredEvent } from "./isDeclaredEvent";
import { playEvents } from "./playEvents";
import { preparePlay } from "./preparePlay";

export function prepareProduction(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  bound: IBoundEdit,
): IFilmResult<ProductionReader> {
  const { edit, sequence } = bound;
  const plays: Map<string, IShotReader> = new Map();
  const events: IAutoMovieCompilerFilm.IEvent[] = [];
  const continued: IAutoMovieProductionReader.IContinuity[] = [];
  for (const [i, span] of edit.spans.entries()) {
    const input: typeof sequence.entries[number] = sequence.entries[i]!;
    if (input.type === "gap") continue;
    const binding: IBinding = bound.bindings.get(input.id)!;
    const prepared: IFilmResult<IShotReader> = preparePlay(request, queries, binding, edit, span);
    if (!prepared.success) return playFailure(i, prepared);
    plays.set(input.id, prepared.value);
    const visible: ReturnType<typeof playEvents> = playEvents(request, edit, span, binding, prepared.value);
    if (!visible.success) return playFailure(i, visible);
    for (const event of visible.value) events.push(event);
    for (const [j, id] of (input.requiredEvents ?? []).entries())
      if (visible.value.filter((event: IAutoMovieCompilerFilm.IEvent): boolean =>
        event.id === id && isDeclaredEvent(event)).length !== 1)
        return refuse("film.events", "edit", ["entries", i, "requiredEvents", j], id,
          "One visible shot event", "The event is missing or ambiguous in this play.", "Check this occurrence's trim and event id.");
    for (const [j, requirement] of (input.continuity ?? []).entries()) {
      const prior: ISpan | undefined = edit.spans[i - 1];
      const previous: IShotReader | undefined = prior && plays.get(prior.entry.entryId);
      const found: ReturnType<typeof continuity> = !prior || !previous ? "No play comes before this one." :
        prior.entry.play?.transition ? "The plays are joined by a transition, not by a hard cut." :
          continuity(previous, prepared.value, filmInterval(prior)[1], filmInterval(span)[0], requirement);
      if (typeof found === "string")
        return refuse("film.continuity", "edit", ["entries", i, "continuity", j], requirement.node,
          "Matching measured channels across a hard cut", found,
          "Use the same staged node on each side and align the measured channels.");
      const { node, component, tolerance } = requirement;
      continued.push({ entryId: input.id, node, component, tolerance, ...found });
    }
  }
  for (const span of edit.layers) {
    const { entryId } = span.entry;
    const prepared: IFilmResult<IShotReader> = preparePlay(request, queries, bound.bindings.get(entryId)!, edit, span);
    if (!prepared.success) return playFailure(span.segments, prepared);
    plays.set(entryId, prepared.value);
  }
  events.sort((a: IAutoMovieCompilerFilm.IEvent, b: IAutoMovieCompilerFilm.IEvent): number => a.productionSecond - b.productionSecond);
  return { success: true, value: new ProductionReader(bound, plays, events, continued) };
}
