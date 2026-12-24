import type {
  IAutoMovieCompilerFilm, IAutoMovieCompilerRequest, IAutoMovieMotionInterval, IAutoMoviePerformanceReader,
} from "@automovie/interface";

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
import type { IStagedScene } from "../staged/IStagedScene";
import { prepareStagedScene } from "../staged/prepareStagedScene";
import { filmInterval } from "./filmInterval";
import { eventFact } from "./eventFact";
import { eventFrames } from "./eventFrames";
import type { IShotReader } from "./IShotReader";
import { stagedFacts } from "./stagedFacts";

export function playEvents(
  request: IAutoMovieCompilerRequest, edit: IEdit, span: ISpan, binding: IBinding, prepared?: IShotReader,
): IFilmResult<IAutoMovieCompilerFilm.IEvent[]> {
  const [start, end] = filmInterval(span);
  const interval: IAutoMovieMotionInterval = { start, end };
  const { shot, performance, staging } = binding;
  let environment: IShotReader["stage"] | undefined = prepared?.stage;
  function stageOf(segments: readonly (string | number)[], id: string): IFilmResult<IShotReader["stage"]> {
    if (environment === undefined && binding.environment) {
      const stage: ReturnType<typeof request.environment.compile> = request.environment.compile(binding.environment);
      if (!stage.success) return refuse("film.events", "service", segments, id,
        "A resolved stage", stage.errors[0]!.reason, stage.errors[0]!.fix);
      environment = stage.value;
    }
    return { success: true, value: environment ?? null };
  }
  let staged: IStagedScene | null = prepared?.staged ?? null;
  let reader: IAutoMoviePerformanceReader | null = prepared && !prepared.staged ? prepared.reader : null;
  if (!prepared && staging) {
    const stage: ReturnType<typeof stageOf> = stageOf(["scene", "environment"], binding.scene.id);
    if (!stage.success) return stage;
    // Only the facts of the events are asked, so no feature of the camera is looked up.
    const played: IFilmResult<IStagedScene> = prepareStagedScene(request, { shot, staging },
      { points: new Map(), regions: new Map() }, stage.value?.placements ?? [], null);
    if (!played.success) return played;
    staged = played.value;
  } else if (!prepared) {
    const joints: Set<string> = new Set();
    for (const event of shot.events ?? [])
      for (const fact of event.predicates ?? []) if (fact.kind === "joint-angle") joints.add(fact.actor);
    const projected: ReturnType<typeof request.motion.author.prepare> = request.motion.author.prepare(performance!,
      { interval, keypoints: [...joints], frames: eventFrames(shot.events) });
    if (!projected.success) return refuse("film.events", "service", ["scene", "performance"], performance!.id,
      "A performance event window", projected.errors[0]!.reason, projected.errors[0]!.fix);
    reader = projected.value;
  }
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
      entryId: span.entry.entryId, shotId: shot.id, shotSecond: displayTime(local),
      filmSecond,
    });
  }
  for (const [i, event] of binding.range.events.entries()) {
    const before: number = events.length;
    add(event.id, event.second, null, null, null);
    const predicates = shot.events?.[i]?.predicates;
    if (events.length === before || !predicates?.length) continue;
    const { filmSecond } = events[before]!;
    const pose: ReturnType<IAutoMoviePerformanceReader["read"]> | null = reader && reader.read({ filmSecond });
    const stage: ReturnType<typeof stageOf> = stageOf(["events", i], event.id);
    if (!stage.success) return stage;
    if (pose && !pose.success)
      return refuse("film.events", "service", ["events", i], event.id, "A measured performance and stage",
        "The event pose cannot be read.", "Review the performance and declared stage.");
    const source: Parameters<typeof eventFact>[0] = pose ? { performance: pose.value, environment: stage.value } :
      stagedFacts(staged!, staged!.read(filmSecond), stage.value);
    for (const [j, predicate] of predicates.entries()) {
      const fact: ReturnType<typeof eventFact> = eventFact(source, predicate);
      if (!fact.holds)
        return refuse("film.events", "edit", ["events", i, "predicates", j], predicate,
          "A measured fact at the event instant", fact.reason, fact.value === null ?
            "Name a subject and a channel that the scene contains." : "Correct the motion, or the value the event declares.");
    }
  }
  // @todo A published event has no field for an event of a staging. Every begin,
  // end, impact and instant of a staged scene is listed once it has one.
  if (!reader) return { success: true, value: events };
  for (const event of reader.events) add(event.name, subtractTime(exactSeconds(event.filmSecond), span.origin), event, null, null);
  for (const cue of reader.cues) add(cue.event, subtractTime(exactSeconds(cue.filmSecond), span.origin), null, cue, null);
  for (const hit of reader.interactions) add(hit.id, subtractTime(exactSeconds(hit.filmSecond), span.origin), null, null, hit);
  for (const step of reader.footfalls)
    add(step.id, subtractTime(exactSeconds(step.filmSecond), span.origin), null, null, null, step);
  return { success: true, value: events };
}
