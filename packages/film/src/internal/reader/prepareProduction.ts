import type { IAutoMovieCompilerFilm, IAutoMovieCompilerRequest } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IBoundEdit } from "../binding/IBoundEdit";
import type { IFilmResult } from "../binding/IFilmResult";
import type { filmQueries } from "../binding/filmQueries";
import { refuse } from "../diagnostics/refuse";
import type { ISpan } from "../edit-clock/ISpan";
import type { IShotReader } from "./IShotReader";
import { ProductionReader } from "./ProductionReader";
import { continuity } from "./continuity";
import { filmInterval } from "./filmInterval";
import { gridSamples } from "./gridSamples";
import { playEvents } from "./playEvents";
import { prepareShot } from "./prepareShot";

export function prepareProduction(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  bound: IBoundEdit,
): IFilmResult<ProductionReader> {
  const { edit, sequence } = bound;
  const plays: Map<string, IShotReader> = new Map();
  const events: IAutoMovieCompilerFilm.IEvent[] = [];
  for (const [i, span] of edit.spans.entries()) {
    const input: typeof sequence.entries[number] = sequence.entries[i]!;
    if (input.type === "gap") continue;
    const binding: IBinding = bound.bindings.get(input.id)!;
    const samples: number[] = [];
    if (binding.shot.clearance.type === "push") {
      const grid: ReturnType<typeof gridSamples> = gridSamples({ rate: edit.display.rate, origin: 0 },
        [span.entry.activeStart, span.entry.activeEnd], { edit, span });
      if (!grid.success) return grid;
      for (const sample of grid.value) samples.push(sample.filmSecond);
    }
    const interval: readonly [number, number] = filmInterval(span);
    const prepared: IFilmResult<IShotReader> = prepareShot(request, queries, binding, samples, interval, true, true);
    if (!prepared.success) return prepared;
    plays.set(input.id, prepared.value);
    const visible: ReturnType<typeof playEvents> = playEvents(request.motion, edit, span, binding, prepared.value);
    if (!visible.success) return visible;
    for (const event of visible.value) events.push(event);
    for (const [j, id] of (input.requiredEvents ?? []).entries())
      if (visible.value.filter((event: IAutoMovieCompilerFilm.IEvent): boolean =>
        event.id === id && !event.action && !event.cue && !event.interaction && !event.footfall).length !== 1)
        return refuse("film.events", "edit", ["entries", i, "requiredEvents", j], id,
          "One visible shot event", "The event is missing or ambiguous in this play.", "Check this occurrence's trim and event id.");
    for (const [j, requirement] of (input.continuity ?? []).entries()) {
      const prior: ISpan | undefined = edit.spans[i - 1];
      const previous: IShotReader | undefined = prior && plays.get(prior.entry.entryId);
      if (!prior || !previous || prior.entry.play?.transition ||
        !continuity(previous, prepared.value, filmInterval(prior)[1], interval[0], requirement))
        return refuse("film.continuity", "edit", ["entries", i, "continuity", j], requirement.node,
          "Matching measured channels across a hard cut", "The requested channel is missing, ambiguous or discontinuous.",
          "Use the same staged node on each side and align the measured channels.");
    }
  }
  events.sort((a: IAutoMovieCompilerFilm.IEvent, b: IAutoMovieCompilerFilm.IEvent): number => a.productionSecond - b.productionSecond);
  return { success: true, value: new ProductionReader(bound, plays, events) };
}
