import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { gatherCauses } from "../diagnostics/gatherCauses";
import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameIndex } from "../edit-clock/frameIndex";
import { subtractTime } from "../edit-clock/subtractTime";
import type { IStagedScene } from "../staged/IStagedScene";
import type { IStages } from "../staged/IStages";
import { addressText } from "../staged/addressText";
import { prepareStagedScene } from "../staged/prepareStagedScene";
import type { IShotReader } from "./IShotReader";
import { activePlayTime } from "./activePlayTime";
import { eventEnvironment } from "./eventEnvironment";
import { eventFact } from "./eventFact";
import { prepareRidingPlaces } from "./prepareRidingPlaces";
import { prepareStagePoses } from "./prepareStagePoses";
import { readSceneEnvironment } from "./readSceneEnvironment";
import { replacedPaths } from "./replacedPaths";
import { resolveTimedSpanAt } from "./resolveTimedSpanAt";
import { sceneTimeline } from "./sceneTimeline";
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
    environment = gatherCauses(found, "film.events", { segments, value: id }, stage);
    return environment;
  }
  let staged: IStagedScene | null = prepared?.staged ?? null;
  let spans: readonly IStages.ISpan[] | undefined;
  let declaration: IStages.Declaration["value"] | undefined;
  function base(): IStages.Declaration["value"] {
    if (declaration !== undefined) return declaration;
    declaration = binding.environment && environment && typeof request.run === "function"
      ? gatherCauses(found, "film.events",
          { segments: ["scene", "environment"], value: binding.scene.id },
          readSceneEnvironment(request, stages, binding.environment))
      : null;
    return declaration;
  }
  if (!prepared) {
    const stage: IShotReader["stage"] = stageOf(
      ["scene", "environment"],
      binding.scene.id,
    );
    // Only the facts of the events are asked, so no feature of the camera is looked up.
    const repeated = staging.compiled.motion.replacements === undefined &&
      [...staging.replaces.values()].some(({ iterations }) => iterations.length);
    staged = gather(found, prepareStagedScene(request, stages, { shot, staging },
      { frames: new Map(), regions: new Map() }, stage?.placements ?? [], null,
      undefined, repeated ? base()?.space : undefined));
  }
  let poseAt = prepared?.posedStageAt;
  const rides = new Map<IStages.ILayout | null, prepareRidingPlaces.IPrepared | null>();
  let excludedRides: ReturnType<typeof replacedPaths> | undefined;
  function layoutAt(second: number, side?: AutoMovieCompilerSide): IShotReader["stage"] {
    if (!staged?.motion.environmentStates?.length) return environment ?? null;
    spans ??= sceneTimeline(stages, binding, base(), staged.motion, (layout) => {
      gatherCauses(found, "film.events",
        { segments: ["scene", "environment"], value: binding.scene.id }, layout.result);
    });
    return resolveTimedSpanAt(spans, second, side)?.layout?.result.value ?? environment ?? null;
  }
  function ridingAt(scene: IStagedScene, second: number, side: AutoMovieCompilerSide): prepareRidingPlaces.IPrepared | null {
    if (!scene.placed.size) return null;
    if (prepared) return prepared.ridingAt?.(second, side) ?? null;
    const selected = spans && resolveTimedSpanAt(spans, second, side)?.layout;
    const layout = selected?.result.value ? selected : null;
    const known = rides.get(layout);
    if (known !== undefined) return known;
    const stage = layout?.result.value ?? environment;
    const declaration = layout?.declaration ?? base();
    if (!stage || !declaration) return null;
    const reader = prepareRidingPlaces(
      declaration, stage, excludedRides ??= replacedPaths(scene, staging),
      request.environment?.prepareRiding
        ? (source) => gatherCauses(found, "film.events",
            { segments: ["scene", "environment"], value: binding.scene.id },
            request.environment.prepareRiding!(source))
        : undefined,
    );
    for (const reason of reader?.findings ?? [])
      fault("service", ["scene", "environment"], binding.scene.id,
        "A resolved riding placement", reason, "Correct the carrier and its riding place.");
    rides.set(layout, reader);
    return reader;
  }
  const events: IAutoMovieCompilerFilm.IEvent[] = [];
  function add(
    id: string,
    local: IRatio,
    origin: Pick<IAutoMovieCompilerFilm.IEvent, "staged" | "act"> = {},
  ): void {
    const time: IRatio | null = activePlayTime(span, local);
    if (time === null) return;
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
    const scene = staged;
    const sample = scene.read(filmSecond);
    let layout: IShotReader["stage"] | undefined;
    const source = stagedFacts(scene, sample, () => {
      if (layout !== undefined) return layout;
      if (!poseAt && prepared?.stageAt) {
        layout = prepared.stageAt(filmSecond, sample.side);
        return layout;
      }
      poseAt ??= prepareStagePoses(request, stages, scene, layoutAt).resolvePosedStageAt;
      layout = eventEnvironment(
        scene, sample, poseAt,
        (second, side) => ridingAt(scene, second, side ?? sample.side),
        (answer) => gatherCauses(found, "film.events", { segments: ["events", i], value: event.id }, answer),
      );
      return layout;
    });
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
