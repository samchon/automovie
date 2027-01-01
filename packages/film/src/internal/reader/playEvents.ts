import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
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
import { namedBodies } from "../staged/namedBodies";
import { prepareStagedScene } from "../staged/prepareStagedScene";
import type { IFactReader } from "./IFactReader";
import type { IShotReader } from "./IShotReader";
import { activePlayTime } from "./activePlayTime";
import { eventEnvironment } from "./eventEnvironment";
import { eventFact } from "./eventFact";
import { filmInterval } from "./filmInterval";
import { prepareRidingPlaces } from "./prepareRidingPlaces";
import { prepareStagePoses } from "./prepareStagePoses";
import { readSceneEnvironment } from "./readSceneEnvironment";
import { replacedPaths } from "./replacedPaths";
import { multiGroundStateIssues } from "./multiGroundStateIssues";
import { selectTimedLayout } from "./selectTimedLayout";
import { selectTimedSpan } from "./selectTimedSpan";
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
  let spansMotion: IAutoMovieStagedMotion | undefined;
  function ensureSpans(motion: IAutoMovieStagedMotion): readonly IStages.ISpan[] {
    if (spans !== undefined &&
      (spansMotion === motion || spansMotion?.environmentStates === motion.environmentStates))
      return spans;
    spans = sceneTimeline(stages, binding, base(), motion, (layout) => {
      gatherCauses(found, "film.events",
        { segments: ["scene", "environment"], value: binding.scene.id }, layout.result);
    });
    spansMotion = motion;
    return spans;
  }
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
    function eventLayoutAt(second: number, side?: AutoMovieCompilerSide): IShotReader["stage"] {
      const motion = staging.compiled.motion;
      if (!motion.environmentStates?.length) return environment ?? null;
      return selectTimedLayout(ensureSpans(motion), second, side)?.result.value ?? environment ?? null;
    }
    // Only the facts of the events are asked, so no feature of the camera is looked up.
    const repeated = staging.compiled.motion.replacements === undefined &&
      [...staging.replaces.values()].some(({ iterations }) => iterations.length);
    staged = gather(found, prepareStagedScene(request, stages, { shot, staging },
      { frames: new Map(), regions: new Map() }, stage?.placements ?? [], {
        radius: 0,
        layoutAt: eventLayoutAt,
        world: () => ({ success: true, value: { key: "events", anchored: [], movable: [] } }),
      }, undefined, repeated ? base()?.space : undefined));
    if (staged !== null) {
      for (const issue of multiGroundStateIssues(binding, staged.motion)) {
        fault(
          "edit",
          ["scene", "environment"],
          issue.key,
          "One environment ground body whose timed states the scene can draw",
          `Timed environment state for ${issue.key} targets ground "${issue.root}" among several grounds of the scene (${issue.grounds.join(", ")}); the scene draws one environment layout, so this state cannot be shown.`,
          "Select one environment ground body for the scene or change the environment declaration instead.",
        );
      }
    }
  }
  let poseAt = prepared?.posedStageAt;
  const rides = new Map<IStages.ILayout | null, prepareRidingPlaces.IPrepared | null>();
  let excludedRides: ReturnType<typeof replacedPaths> | undefined;
  function layoutAt(second: number, side?: AutoMovieCompilerSide): IShotReader["stage"] {
    if (!staged?.motion.environmentStates?.length) return environment ?? null;
    return selectTimedLayout(ensureSpans(staged.motion), second, side)?.result.value ?? environment ?? null;
  }
  function ridingAt(scene: IStagedScene, second: number, side: AutoMovieCompilerSide): prepareRidingPlaces.IPrepared | null {
    if (!scene.placed.size) return null;
    if (prepared) return prepared.ridingAt?.(second, side) ?? null;
    const selected = selectTimedSpan(ensureSpans(scene.motion), second, side)?.layout;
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
    id: string | (() => string),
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
      id: typeof id === "string" ? id : id(),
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
    const facts = predicates;
    // A riding placement may depend on a carrier outside the named set and
    // the scene reader applies the timed pickup mask to those bodies.
    let sampled: IAutoMovieStagedSample | undefined;
    function atEvent(): IAutoMovieStagedSample {
      if (sampled) return sampled;
      if (scene.placed.size) {
        sampled = scene.read(filmSecond);
        return sampled;
      }
      const needed = new Set<number>();
      function include(id: string): void {
        const body = scene.names.bodies.get(id);
        if (body !== undefined) needed.add(body);
      }
      function point(selector: Parameters<IFactReader["point"]>[0]): void {
        if (selector.kind === "feature") {
          for (const id of namedBodies(selector.frame)) include(id);
        } else if (selector.kind !== "point") include(selector.id);
      }
      for (const predicate of facts) {
        if (predicate.kind === "coordinate") include(predicate.body);
        else if (predicate.kind === "position") point(predicate.subject);
        else {
          point(predicate.from);
          point(predicate.to);
        }
      }
      sampled = needed.size < scene.motion.bodies.length
        ? scene.playerFor(needed).read({ second: filmSecond })
        : scene.read(filmSecond);
      return sampled;
    }
    // A constant or a successfully followed feature needs no body sample.
    const sample: Pick<IAutoMovieStagedSample, "bodies" | "second" | "side"> = {
      second: filmSecond,
      side: "right",
      get bodies() { return atEvent().bodies; },
    };
    let layout: IShotReader["stage"] | undefined;
    const source = stagedFacts(scene, sample, () => {
      if (layout !== undefined) return layout;
      if (!poseAt && prepared?.stageAt) {
        layout = prepared.stageAt(filmSecond, sample.side);
        return layout;
      }
      poseAt ??= prepareStagePoses(request, stages, scene, layoutAt).resolvePosedStageAt;
      layout = eventEnvironment(
        scene, atEvent(), poseAt,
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
  if (!staged?.motion.events?.length && !staged?.motion.groups?.length)
    return conclude(events, found);
  // Use a wider window for rejection only. Both rounded endpoints and
  // either direction still go through the exact half-open clock above.
  const [from, to] = filmInterval(span);
  const margin: number = Number.EPSILON * Math.max(1, Math.abs(from), Math.abs(to));
  const lower: number = Math.min(from, to) - margin;
  const upper: number = Math.max(from, to) + margin;
  function visible(second: number): boolean {
    return !(second < lower || second > upper);
  }
  function localTo(filmSecond: number): IRatio {
    return subtractTime(exactSeconds(filmSecond), span.origin);
  }
  for (const event of staged?.motion.events ?? [])
    if (visible(event.second))
      add(() => `${addressText(event.statement)}@${event.kind}`, localTo(event.second), { staged: event });
  for (const act of staged?.motion.groups ?? []) {
    let id: string | undefined;
    const address = (): string => {
      id ??= addressText(act.statement);
      return id;
    };
    if (visible(act.interval.start))
      add(() => `${address()}@begin`, localTo(act.interval.start), { act });
    if (visible(act.interval.end))
      add(() => `${address()}@end`, localTo(act.interval.end), { act });
  }
  return conclude(events, found);
}
