import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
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
import { orderTime } from "../edit-clock/orderTime";
import { outputTime } from "../edit-clock/outputTime";
import { subtractTime } from "../edit-clock/subtractTime";
import type { IStagedScene } from "../staged/IStagedScene";
import type { IStages } from "../staged/IStages";
import { addressText } from "../staged/addressText";
import { prepareStagedScene } from "../staged/prepareStagedScene";
import type { IShotReader } from "./IShotReader";
import { eventFact } from "./eventFact";
import { stagedFacts } from "./stagedFacts";

/**
 * List what happens in the visible part of a play: the events that its shot declares,
 * then those of its motion in their order.
 *
 * An event of the motion has the address of its statement, `@` and its kind for an id. Each
 * act, which is a group, a cycle or a choice of the staging, begins and ends in the same way.
 * An event is listed whether or not the facts hold that its shot declares at it, and
 * each fact that does not hold, or cannot be measured, is a finding.
 */
export function playEvents(
  request: IAutoMovieCompilerRequest, stages: IStages, edit: IEdit, span: ISpan, binding: IBinding, prepared?: IShotReader,
): IFilmResult<IAutoMovieCompilerFilm.IEvent[], IAutoMovieCompilerFilm.IEvent[]> {
  const { shot, staging } = binding;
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
    const stage: ReturnType<IStages["environment"]> = stages.environment(
      binding.environment,
    );
    for (const { reason, fix } of stage.success ? [] : stage.errors)
      fault("service", segments, id, "A resolved stage", reason, fix);
    environment = stage.value;
    return environment;
  }
  let staged: IStagedScene | null = prepared?.staged ?? null;
  if (!prepared) {
    const stage: IShotReader["stage"] = stageOf(
      ["scene", "environment"],
      binding.scene.id,
    );
    // Only the facts of the events are asked, so no feature of the camera is looked up.
    staged = gather(found, prepareStagedScene(request, stages, { shot, staging },
      { frames: new Map(), regions: new Map() }, stage?.placements ?? [], null));
  }
  const events: IAutoMovieCompilerFilm.IEvent[] = [];
  function add(
    id: string,
    local: IRatio,
    origin: Pick<IAutoMovieCompilerFilm.IEvent, "staged" | "act"> = {},
  ): void {
    const time: IRatio = outputTime(span, local);
    if (
      orderTime(time, span.activeStart) < 0n ||
      orderTime(span.activeEnd, time) <= 0n
    )
      return;
    const index: number | null = frameIndex(time, edit.display.rate, "nearest");
    const frame: number | null = index !== null && index < edit.count
      ? index
      : null;
    const filmSecond: number = displayTime(addTime(span.origin, local));
    events.push({
      id,
      ...origin,
      productionSecond: displayTime(time),
      frame,
      entryId: span.entry.entryId,
      shotId: shot.id,
      shotSecond: displayTime(local),
      filmSecond,
    });
  }
  let indices: Map<string, number> | undefined;
  for (const event of binding.range.events) {
    const before: number = events.length;
    add(event.id, event.second);
    if (events.length === before) continue;
    // A binding can omit events. Findings still name the original first declaration.
    if (!indices) {
      indices = new Map();
      for (const [index, { id }] of (shot.events ?? []).entries())
        if (!indices.has(id)) indices.set(id, index);
    }
    const i = indices.get(event.id);
    if (i === undefined) continue;
    const predicates = shot.events?.[i]?.predicates;
    if (!predicates?.length) continue;
    const { filmSecond } = events[before]!;
    if (!staged) {
      fault(
        "service",
        ["events", i],
        event.id,
        "A staging that can be read",
        "The staging has no motion, so the facts of the event are not measured.",
        "Correct the staging of the scene.",
      );
      continue;
    }
    const source: Parameters<typeof eventFact>[0] = stagedFacts(
      staged,
      staged.read(filmSecond),
      stageOf(["events", i], event.id),
    );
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
  for (const act of staged?.motion.groups ?? []) {
    const id: string = addressText(act.statement);
    add(`${id}@begin`, localTo(act.interval.start), { act });
    add(`${id}@end`, localTo(act.interval.end), { act });
  }
  return conclude(events, found);
}
