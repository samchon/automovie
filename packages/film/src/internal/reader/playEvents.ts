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

export function playEvents(
  motion: IAutoMovieCompilerMotion, edit: IEdit, span: ISpan, binding: IBinding, prepared?: IAutoMoviePerformanceReader,
): IFilmResult<IAutoMovieCompilerFilm.IEvent[]> {
  const [start, end] = filmInterval(span);
  const interval: IAutoMovieMotionInterval = { start, end };
  const actions: ReturnType<typeof motion.eventWindow> = motion.eventWindow(binding.performance, interval);
  if (!actions.success) return refuse("film.events", "service", ["entries", span.entry.entryId], binding.performance.id,
    "A performance event window", actions.errors[0]!.reason, actions.errors[0]!.fix);
  const reader: IAutoMoviePerformanceReader | null = prepared ?? motion.prepare(binding.performance, { interval, performers: [] }).value;
  if (!reader) return refuse("film.events", "service", ["entries", span.entry.entryId], binding.performance.id,
    "A performance cue window", "Cue data is unavailable.", "Check the performance window.");
  const events: IAutoMovieCompilerFilm.IEvent[] = [];
  function add(id: string, local: IRatio, action: IAutoMoviePerformanceReader.IEvent | null,
    cue: IAutoMoviePerformanceReader.ICue | null, interaction: IAutoMoviePerformanceReader.IInteraction | null): void {
    const time: IRatio = outputTime(span, local);
    if (subtractTime(time, span.activeStart).n < 0n || subtractTime(span.activeEnd, time).n <= 0n) return;
    const index: number | null = frameIndex(time, edit.display.rate, "nearest");
    events.push({
      id, action, cue, interaction, sound: null, productionSecond: displayTime(time),
      frame: index !== null && index < edit.count ? index : null,
      entryId: span.entry.entryId, shotId: binding.shot.id, shotSecond: displayTime(local),
      filmSecond: displayTime(addTime(span.origin, local)),
    });
  }
  for (const event of binding.range.events) add(event.id, event.second, null, null, null);
  for (const event of actions.value) add(event.name, subtractTime(exactSeconds(event.filmSecond), span.origin), event, null, null);
  for (const cue of reader.cues) add(cue.event, subtractTime(exactSeconds(cue.filmSecond), span.origin), null, cue, null);
  for (const hit of reader.interactions) add(hit.id, subtractTime(exactSeconds(hit.filmSecond), span.origin), null, null, hit);
  return { success: true, value: events };
}
