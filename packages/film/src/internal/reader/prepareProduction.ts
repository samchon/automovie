import type {
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
  IAutoMovieFilmCutMeasure,
  IAutoMovieProductionReader,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import type { IBoundEdit } from "../binding/IBoundEdit";
import type { IFilmResult } from "../binding/IFilmResult";
import type { filmQueries } from "../binding/filmQueries";
import { traceRequest } from "../binding/traceRequest";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { displayTime } from "../edit-clock/displayTime";
import type { ISpan } from "../edit-clock/ISpan";
import { spanSegments } from "../edit-clock/spanSegments";
import { subtractTime } from "../edit-clock/subtractTime";
import type { IStages } from "../staged/IStages";
import { prepareStages } from "../staged/prepareStages";
import type { IShotReader } from "./IShotReader";
import type { ITextureUses } from "./ITextureUses";
import { ProductionReader } from "./ProductionReader";
import { collectTextureUses } from "./collectTextureUses";
import { continuity } from "./continuity";
import { cutView } from "./cutView";
import { filmInterval } from "./filmInterval";
import { isDeclaredEvent } from "./isDeclaredEvent";
import { judgeCut } from "./judgeCut";
import { measureCut } from "./measureCut";
import { playEvents } from "./playEvents";
import { preparePlay } from "./preparePlay";
import type { resolveShotScreenLayers } from "./resolveShotScreenLayers";
import { sameScene } from "./sameScene";
import { shareFontFindings } from "./shareFontFindings";

/**
 * Prepare every play of an edit for reading.
 *
 * A play whose shot cannot be drawn keeps its time and stays black. An event or a
 * continuity that the edit requires and does not get is told, and the film plays on.
 * Null remains when no play at all can be drawn.
 */
export function prepareProduction(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  bound: IBoundEdit,
  found: IFindings = { errors: [], warnings: [] },
  checkRevision?: IStages["checkRevision"],
): IFilmResult<ProductionReader, ProductionReader | null> {
  const { edit, sequence } = bound;
  const stages: IStages = prepareStages(
    request,
    queries.populationModel?.bind(undefined, request),
    checkRevision,
  );
  const admitFonts: ReturnType<typeof shareFontFindings> = shareFontFindings(
    sequence.ledger,
  );
  const textures: ITextureUses | undefined = sequence.ledger
    ? collectTextureUses()
    : undefined;
  const plays: Map<string, IShotReader> = new Map();
  const playDependencies: Map<string, IAutoMovieCompilerDependency[]> =
    new Map();
  const events: IAutoMovieCompilerFilm.IEvent[] = [];
  const continued: IAutoMovieProductionReader.IContinuity[] = [];
  const cuts: IAutoMovieFilmCutMeasure[] = [];
  let knownShots: Map<string, resolveShotScreenLayers.IShotDeclaration> | undefined;
  for (const binding of bound.bindings.values()) {
    const hasShotLayer: boolean = (binding.shot.surfaceGraphics ?? []).some(
      (track) =>
        track.keys.some((key) =>
          key.graphic.layers.some((layer) => layer.kind === "shot"),
        ),
    );
    if (!hasShotLayer) continue;
    knownShots = new Map();
    for (const [entryId, candidate] of bound.bindings) {
      if (knownShots.has(candidate.shot.id)) continue;
      const layers: resolveShotScreenLayers.DynamicLayer[] = [];
      for (const track of candidate.shot.surfaceGraphics ?? []) {
        for (const key of track.keys) {
          for (const layer of key.graphic.layers) {
            if (
              layer.kind === "feed" ||
              layer.kind === "shot" ||
              layer.kind === "footage"
            ) {
              layers.push(layer);
            }
          }
        }
      }
      knownShots.set(candidate.shot.id, {
        entryId,
        duration: displayTime(
          subtractTime(candidate.range.end, candidate.range.start),
        ),
        layers,
      });
    }
    break;
  }
  function recordPlayDeps(
    entryId: string,
    extra: readonly IAutoMovieCompilerDependency[],
  ): void {
    let list: IAutoMovieCompilerDependency[] | undefined =
      playDependencies.get(entryId);
    if (list === undefined) {
      const initial = bound.entryDependencies?.get(entryId);
      if (initial?.length) request.debit?.("dependencies", initial.length);
      list = [...(initial ?? [])];
      playDependencies.set(entryId, list);
    }
    if (extra.length) request.debit?.("dependencies", extra.length);
    for (const dep of extra) list.push(dep);
  }
  function prepare(span: ISpan): IShotReader | null {
    const { entryId, play } = span.entry;
    const place: readonly (string | number)[] = spanSegments(span);
    const captured = stages.captureDependencies
      ? stages.captureDependencies(() =>
          traceRequest(request, () =>
            preparePlay(
              request,
              stages,
              queries,
              bound.bindings.get(entryId)!,
              edit,
              span,
              undefined,
              knownShots,
              admitFonts,
              textures,
            ),
          ),
        )
      : {
          value: traceRequest(request, () =>
            preparePlay(
              request,
              stages,
              queries,
              bound.bindings.get(entryId)!,
              edit,
              span,
              undefined,
              knownShots,
              admitFonts,
              textures,
            ),
          ),
          dependencies: [] as readonly IAutoMovieCompilerDependency[],
        };
    recordPlayDeps(entryId, [
      captured.value.dependency,
      ...captured.dependencies,
    ]);
    const prepared: IShotReader | null = gather(
      found,
      captured.value.value,
      place,
    );
    if (prepared) plays.set(entryId, prepared);
    else found.errors.push(filmFinding("film.prepare", "edit", [...place, "shot"], play!.shotId, "A shot that can be drawn",
      `Nothing of this shot can be drawn. From ${span.entry.activeStart} s to ${span.entry.activeEnd} s it is black.`,
      "Correct the other findings of this shot."));
    return prepared;
  }
  for (const [i, span] of edit.spans.entries()) {
    const input: typeof sequence.entries[number] = sequence.entries[span.index]!;
    if (input.type === "gap") continue;
    const play: IShotReader | null = prepare(span);
    if (!play) continue;
    const place: readonly (string | number)[] = spanSegments(span);
    const capturedEvents = stages.captureDependencies
      ? stages.captureDependencies(() =>
          traceRequest(request, () =>
            playEvents(request, stages, edit, span, play.binding, play),
          ),
        )
      : {
          value: traceRequest(request, () =>
            playEvents(request, stages, edit, span, play.binding, play),
          ),
          dependencies: [] as readonly IAutoMovieCompilerDependency[],
        };
    recordPlayDeps(span.entry.entryId, [
      capturedEvents.value.dependency,
      ...capturedEvents.dependencies,
    ]);
    const visible: readonly IAutoMovieCompilerFilm.IEvent[] =
      gather(found, capturedEvents.value.value, place) ?? [];
    for (const event of visible) events.push(event);
    const required: readonly string[] | undefined = input.requiredEvents;
    if (required?.length) {
      const declaredCounts: Map<string, number> = new Map();
      for (const event of visible)
        if (isDeclaredEvent(event))
          declaredCounts.set(event.id, (declaredCounts.get(event.id) ?? 0) + 1);
      for (const [j, id] of required.entries())
        if (declaredCounts.get(id) !== 1)
          found.errors.push(filmFinding("film.events", "edit", [...place, "requiredEvents", j], id,
            "One visible shot event", "The event is missing or ambiguous in this play.", "Check this occurrence's trim and event id."));
    }
    const prior: ISpan | undefined = edit.spans[i - 1];
    const previous: IShotReader | undefined = prior?.index === span.index - 1
      ? plays.get(prior.entry.entryId)
      : undefined;
    const joined = !prior || !previous
      ? "No play is drawn directly before this one."
      : prior.entry.play?.transition
        ? "The plays are joined by a transition, not by a hard cut."
        : {
            prior,
            previous,
            before: filmInterval(prior)[1],
            after: filmInterval(span)[0],
          };
    const cut: IAutoMovieFilmCutMeasure | string = typeof joined === "string"
      ? joined
      : sameScene(joined.previous, play)
        ? {
            outgoing: joined.prior.entry.entryId,
            incoming: input.id,
            ...measureCut(
              cutView(joined.previous, joined.before, "left"),
              cutView(play, joined.after),
            ),
          }
        : "The two plays show different scenes.";
    if (typeof cut !== "string") cuts.push(cut);
    const judged: IFindings = judgeCut(cut, input.cut ?? [], place);
    found.errors.push(...judged.errors);
    found.warnings.push(...judged.warnings);
    if (!input.continuity?.length) continue;
    // Only valid body requests need the two poses, regardless of the
    // number or order of the links and channels measured at this cut.
    let pair: readonly [IAutoMovieStagedSample, IAutoMovieStagedSample] | undefined;
    const poses = typeof joined === "string" ? undefined : (): readonly [IAutoMovieStagedSample, IAutoMovieStagedSample] => {
      pair ??= [
        joined.previous.staged.read(joined.before, "left"),
        play.staged.read(joined.after),
      ];
      return pair;
    };
    for (const [j, requirement] of input.continuity.entries()) {
      const compared: ReturnType<typeof continuity> = typeof joined === "string"
        ? joined
        : continuity(
            joined.previous,
            play,
            joined.before,
            joined.after,
            requirement,
            poses,
          );
      const { node, component, tolerance } = requirement;
      if (typeof compared !== "string")
        continued.push({ entryId: input.id, node, component, tolerance, ...compared });
      else found.errors.push(filmFinding("film.continuity", "edit", [...place, "continuity", j], node,
        "Matching measured channels across a hard cut", compared,
        "Use the same staged node on each side and align the measured channels."));
    }
  }
  for (const span of edit.layers) prepare(span);
  if (
    !plays.size &&
    edit.spans.some(({ entry }): boolean => entry.type === "play")
  )
    return conclude<ProductionReader | null>(null, found);
  events.sort(
    (
      a: IAutoMovieCompilerFilm.IEvent,
      b: IAutoMovieCompilerFilm.IEvent,
    ): number => a.productionSecond - b.productionSecond,
  );
  const reader = new ProductionReader(
    bound,
    plays,
    events,
    continued,
    cuts,
    found,
    stages,
    playDependencies,
    textures?.snapshot(),
    request.work,
  );
  // A finding's value or cause can refer to a declaration used by the
  // reader. Give the first caller the same isolation as every later caller.
  return conclude<ProductionReader | null>(reader, reader.preparationFindings);
}
