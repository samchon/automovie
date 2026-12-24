import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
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
import { addressText } from "../staged/addressText";
import { prepareStagedScene } from "../staged/prepareStagedScene";
import type { IShotReader } from "./IShotReader";
import { eventFact } from "./eventFact";
import { eventFrames } from "./eventFrames";
import { filmInterval } from "./filmInterval";
import { stagedFacts } from "./stagedFacts";

/**
 * List what happens in the visible part of a play: the events that its shot declares,
 * then those of its motion in their order.
 *
 * An event of a staging has the address of its statement, `@` and its kind for an id.
 * An event is listed whether or not the facts hold that its shot declares at it, and
 * each fact that does not hold, or cannot be measured, is a finding.
 *
 * @todo The begin and the end of each act of a staging are not listed, and no finding says
 *   so. `AutoMovieKinematicsGroupTiming.read` gives the span of one group. It waits for the
 *   prepared scene to carry the groups of its staging and the statements that hold until
 *   something else stops them, because the compiled motion lists neither.
 */
export function playEvents(
  request: IAutoMovieCompilerRequest, edit: IEdit, span: ISpan, binding: IBinding, prepared?: IShotReader,
): IFilmResult<IAutoMovieCompilerFilm.IEvent[], IAutoMovieCompilerFilm.IEvent[]> {
  const [start, end] = filmInterval(span);
  const interval: IAutoMovieMotionInterval = { start, end };
  const { shot, performance, staging } = binding;
  const found: IFindings = { errors: [], warnings: [] };
  function fault(kind: "edit" | "service", segments: readonly (string | number)[], value: unknown,
    expected: string, reason: string, fix: string): void {
    found.errors.push(
      filmFinding("film.events", kind, segments, value, expected, reason, fix),
    );
  }
  let environment: IShotReader["stage"] | undefined = prepared?.stage;
  function stageOf(
    segments: readonly (string | number)[],
    id: string,
  ): IShotReader["stage"] {
    if (environment !== undefined || !binding.environment)
      return environment ??
      null;
    const stage: ReturnType<typeof request.environment.compile> = request.environment.compile(
      binding.environment,
    );
    for (const { reason, fix } of stage.success ? [] : stage.errors)
      fault("service", segments, id, "A resolved stage", reason, fix);
    environment = stage.value;
    return environment;
  }
  let staged: IStagedScene | null = prepared?.staged ?? null;
  let reader: IAutoMoviePerformanceReader | null = prepared && !prepared.staged
    ? prepared.reader
    : null;
  if (!prepared && staging) {
    const stage: IShotReader["stage"] = stageOf(
      ["scene", "environment"],
      binding.scene.id,
    );
    // Only the facts of the events are asked, so no feature of the camera is looked up.
    staged = gather(found, prepareStagedScene(request, { shot, staging },
      { points: new Map(), regions: new Map() }, stage?.placements ?? [], null));
  } else if (!prepared) {
    const joints: Set<string> = new Set();
    for (const event of shot.events ?? [])
      for (const fact of event.predicates ??
        [])
        if (
        fact.kind ===
        "joint-angle"
      )
        joints.add(fact.actor);
    const projected: ReturnType<typeof request.motion.author.prepare> = request.motion.author.prepare(
      performance!,
      { interval, keypoints: [...joints], frames: eventFrames(shot.events) },
    );
    if (!projected.success) fault("service", ["scene", "performance"], performance!.id, "A performance event window",
      `${projected.errors[0]!.reason} Only the events that the shot declares are listed.`, projected.errors[0]!.fix);
    reader = projected.value;
  }
  const events: IAutoMovieCompilerFilm.IEvent[] = [];
  function add(id: string, local: IRatio, origin: Partial<Pick<IAutoMovieCompilerFilm.IEvent,
    "action" | "cue" | "interaction" | "footfall" | "staged">> = {}): void {
    const time: IRatio = outputTime(span, local);
    if (
      subtractTime(time, span.activeStart).n < 0n ||
      subtractTime(span.activeEnd, time).n <= 0n
    )
      return;
    const index: number | null = frameIndex(time, edit.display.rate, "nearest");
    const frame: number | null = index !== null && index < edit.count
      ? index
      : null;
    const filmSecond: number = displayTime(addTime(span.origin, local));
    events.push({
      id,
      action: null,
      cue: null,
      interaction: null,
      footfall: null,
      ...origin,
      productionSecond: displayTime(time),
      frame,
      entryId: span.entry.entryId,
      shotId: shot.id,
      shotSecond: displayTime(local),
      filmSecond,
    });
  }
  for (const event of binding.range.events) {
    const before: number = events.length;
    add(event.id, event.second);
    // The binding leaves out events, so the positions of its own list are not those of the shot.
    const i: number = (shot.events ?? []).findIndex(
      ({ id }): boolean => id === event.id,
    );
    const predicates = shot.events?.[i]?.predicates;
    if (events.length === before || !predicates?.length) continue;
    const { filmSecond } = events[before]!;
    const pose = reader?.read({ filmSecond }).value ?? null;
    if (!pose && !staged) {
      fault(
        "service",
        ["events", i],
        event.id,
        "A measured performance and stage",
        "The event pose cannot be read, so its facts are not measured.",
        "Review the performance and declared stage.",
      );
      continue;
    }
    const stage: IShotReader["stage"] = stageOf(["events", i], event.id);
    const source: Parameters<typeof eventFact>[0] = pose
      ? { performance: pose, environment: stage }
      : stagedFacts(staged!, staged!.read(filmSecond), stage);
    for (const [j, predicate] of predicates.entries()) {
      const fact: ReturnType<typeof eventFact> = eventFact(source, predicate);
      if (!fact.holds) fault("edit", ["events", i, "predicates", j], predicate,
        "A measured fact at the event instant", fact.reason, fact.value === null ?
          "Name a subject and a channel that the scene contains." : "Correct the motion, or the value the event declares.");
    }
  }
  function localTo(filmSecond: number): IRatio {
    return subtractTime(exactSeconds(filmSecond), span.origin);
  }
  for (const event of staged?.motion.events ?? [])
    add(`${addressText(event.statement)}@${event.kind}`, localTo(event.second), { staged: event });
  if (!reader) return conclude(events, found);
  for (const event of reader.events)
    add(event.name, localTo(event.filmSecond), { action: event });
  for (const cue of reader.cues)
    add(cue.event, localTo(cue.filmSecond), { cue });
  for (const hit of reader.interactions)
    add(hit.id, localTo(hit.filmSecond), { interaction: hit });
  for (const step of reader.footfalls)
    add(step.id, localTo(step.filmSecond), { footfall: step });
  return conclude(events, found);
}
