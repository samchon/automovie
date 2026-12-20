import type { IAutoMovieCompilerFilm, IAutoMovieCompilerMotion, IAutoMovieMotionInterval, IAutoMoviePerformanceReader } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameIndex } from "../edit-clock/frameIndex";
import { outputTime } from "../edit-clock/outputTime";
import { subtractTime } from "../edit-clock/subtractTime";
import { filmInterval } from "./filmInterval";
import { eventFact } from "./eventFact";
import type { IShotReader } from "./IShotReader";

export function playEvents(
  motion: IAutoMovieCompilerMotion, edit: IEdit, span: ISpan, binding: IBinding, prepared?: IShotReader,
): IFilmResult<IAutoMovieCompilerFilm.IEvent[]> {
  const [start, end] = filmInterval(span);
  const interval: IAutoMovieMotionInterval = { start, end };
  const actions: ReturnType<typeof motion.eventWindow> = motion.eventWindow(binding.performance, interval);
  if (!actions.success) return refuse("film.events", "service", ["entries", span.entry.entryId], binding.performance.id,
    "A performance event window", actions.errors[0]!.reason, actions.errors[0]!.fix);
  const reader: IAutoMoviePerformanceReader | null = prepared?.reader ?? motion.prepare(binding.performance, { interval }).value;
  if (!reader) return refuse("film.events", "service", ["entries", span.entry.entryId], binding.performance.id,
    "A performance cue window", "Cue data is unavailable.", "Check the performance window.");
  const events: IAutoMovieCompilerFilm.IEvent[] = [];
  function add(id: string, local: IRatio, action: IAutoMoviePerformanceReader.IEvent | null,
    cue: IAutoMoviePerformanceReader.ICue | null, interaction: IAutoMoviePerformanceReader.IInteraction | null,
    footfall: IAutoMoviePerformanceReader.IFootfall | null = null): void {
    const time: IRatio = outputTime(span, local);
    if (subtractTime(time, span.activeStart).n < 0n || subtractTime(span.activeEnd, time).n <= 0n) return;
    const index: number | null = frameIndex(time, edit.display.rate, "nearest");
    const frame: number | null = index !== null && index < edit.count ? index : null;
    const filmSecond: number = displayTime(addTime(span.origin, local));
    events.push({
      id, action, cue, interaction, footfall, productionSecond: displayTime(time), frame,
      entryId: span.entry.entryId, shotId: binding.shot.id, shotSecond: displayTime(local),
      filmSecond,
    });
  }
  for (const [i, event] of binding.range.events.entries()) {
    const before: number = events.length;
    add(event.id, event.second, null, null, null);
    const predicates = binding.shot.events?.[i]?.predicates;
    if (events.length === before || !predicates?.length) continue;
    const view = prepared?.read(events[before]!.filmSecond);
    for (const [j, predicate] of predicates.entries())
      if (!view?.success || !eventFact(view.value, predicate))
        return refuse("film.events", "edit", ["events", i, "predicates", j], predicate,
          "A measured fact at the event instant", "The required fact is false or its subject is unavailable.",
          "Review the selected subject and the measured event pose.");
  }
  for (const event of actions.value) add(event.name, subtractTime(exactSeconds(event.filmSecond), span.origin), event, null, null);
  for (const cue of reader.cues) add(cue.event, subtractTime(exactSeconds(cue.filmSecond), span.origin), null, cue, null);
  for (const hit of reader.interactions) add(hit.id, subtractTime(exactSeconds(hit.filmSecond), span.origin), null, null, hit);
  for (const step of reader.footfalls)
    add(step.id, subtractTime(exactSeconds(step.filmSecond), span.origin), null, null, null, step);
  return { success: true, value: events };
}
