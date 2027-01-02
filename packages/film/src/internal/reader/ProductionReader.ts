import type {
  AutoMovieCompilerSide,
  AutoMovieFilmFindingKind,
  IAutoMovieAssetLedger,
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieFilmCutMeasure,
  IAutoMovieFilmFiller,
  IAutoMovieFilmStack,
  IAutoMovieFilmView,
  IAutoMovieMixFilmSound,
  IAutoMovieMotionInterval,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IBoundEdit } from "../binding/IBoundEdit";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "../diagnostics/IFindings";
import { causedFinding } from "../diagnostics/causedFinding";
import { conclude } from "../diagnostics/conclude";
import { gather } from "../diagnostics/gather";
import { publish } from "../diagnostics/publish";
import { refuse } from "../diagnostics/refuse";
import type { ILayerSpan } from "../edit-clock/ILayerSpan";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { activeLayers } from "../edit-clock/activeLayers";
import { activeSpans } from "../edit-clock/activeSpans";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameTime } from "../edit-clock/frameTime";
import { localTime } from "../edit-clock/localTime";
import { orderTime } from "../edit-clock/orderTime";
import { outputTime } from "../edit-clock/outputTime";
import { pictureIdentity } from "../edit-clock/pictureIdentity";
import { scheduleEdit } from "../edit-clock/scheduleEdit";
import { spanAt } from "../edit-clock/spanAt";
import { spanSegments } from "../edit-clock/spanSegments";
import type { IStages } from "../staged/IStages";
import type { IShotReader } from "./IShotReader";
import { editInstant } from "./editInstant";
import { prepareFrameDependencies } from "./prepareFrameDependencies";
import { productionSound } from "./productionSound";
import { projectInterval } from "./projectInterval";
import { publishView } from "./publishView";
import { readBatch } from "./readBatch";

type IRead<View> = (
  reader: IShotReader,
  second: number,
  side: AutoMovieCompilerSide | undefined,
  local: number,
  found: IFindings,
  span: ISpan,
) => View | null;

/** The number of each body of a motion by its id, listed once per motion. */
const BODY_NUMBERS: WeakMap<object, ReadonlyMap<string, number>> =
  new WeakMap();

/** The numbers of the named bodies of a motion; an id of no body is left out. */
function bodyNumbers(
  motion: { readonly bodies: readonly { readonly id: string }[] },
  ids: readonly string[],
): ReadonlySet<number> {
  let numbers: ReadonlyMap<string, number> | undefined =
    BODY_NUMBERS.get(motion);
  if (numbers === undefined) {
    numbers = new Map(
      motion.bodies.map(({ id }, number): [string, number] => [id, number]),
    );
    BODY_NUMBERS.set(motion, numbers);
  }
  const chosen: Set<number> = new Set();
  for (const id of ids) {
    const number: number | undefined = numbers.get(id);
    if (number !== undefined) chosen.add(number);
  }
  return chosen;
}

const clock: IRead<IAutoMovieProductionReader.IClock> = (
  reader,
  second,
  side,
  shotSecond,
  found,
  span,
) => {
  const location = spanSegments(span);
  if (reader.probe)
    return gather(found, reader.probe(second, side), location)
      ? { shotId: reader.binding.shot.id, shotSecond }
      : null;
  const view = gather(found, reader.read(second, side), location);
  return view && { shotId: view.shotId, shotSecond };
};

const display: IRead<IAutoMovieFilmView> = (
  reader,
  second,
  side,
  local,
  found,
  span,
) => {
  const view = gather(found, reader.read(second, side), spanSegments(span));
  return view && publishView(view, local);
};

/** A play at one shutter time. */
interface IShutter extends IAutoMovieProductionReader.ILayerClock {
  readonly play: IShotReader;
  readonly side: AutoMovieCompilerSide | undefined;
}

/** The schedule contains only records and arrays built by the edit clock. */
function freezeSchedule(value: unknown): void {
  const pending: unknown[] = [value];
  while (pending.length) {
    const row = pending.pop();
    if (!row || typeof row !== "object") continue;
    Object.freeze(row);
    for (const child of Array.isArray(row) ? row : Object.values(row))
      if (child && typeof child === "object") pending.push(child);
  }
}

export class ProductionReader implements IAutoMovieProductionReader {
  readonly #work: IAutoMovieCompilerRequest["work"];
  private readonly preparation: IFindings;
  private mix: IAutoMovieMixFilmSound.IEventPreparation | undefined;
  private cachedSchedule: ReturnType<typeof scheduleEdit> | undefined;
  private readonly indices: Map<string, number> = new Map();
  public readonly type = "production";
  public readonly sequenceId: string;
  public readonly rate: IAutoMovieProductionFrameRate;
  public readonly duration: number;
  public readonly ledger?: IAutoMovieAssetLedger;
  public readonly textures?: NonNullable<IAutoMovieProductionReader["textures"]>;

  public get layout(): IAutoMovieProductionReader["layout"] {
    return structuredClone(this.bound.edit.display);
  }

  public get preparationFindings(): IFindings {
    return this.preparation.errors.length || this.preparation.warnings.length
      ? structuredClone(this.preparation)
      : { errors: [], warnings: [] };
  }

  public readSchedule(): ReturnType<IAutoMovieCompilerFilm["schedule"]> {
    const found: IFindings = this.preparationFindings;
    const value = gather(found, this.scheduleSnapshot());
    return publish<IAutoMovieCompilerFilm.ISchedule>(conclude(value, found));
  }

  public readEvents(): ReturnType<IAutoMovieCompilerFilm["events"]> {
    return publish<readonly IAutoMovieCompilerFilm.IEvent[]>(
      conclude(structuredClone(this.events), this.preparationFindings),
    );
  }

  public scheduleSnapshot(): ReturnType<typeof scheduleEdit> {
    if (this.cachedSchedule === undefined) {
      const base = scheduleEdit(this.bound.edit);
      if (base.success && base.value !== null) {
        const frameDependencies = prepareFrameDependencies({
          bound: this.bound,
          schedule: base.value,
          plays: this.plays,
          events: this.events,
          ...(this.playDependencies === undefined
            ? {}
            : { playDependencies: this.playDependencies }),
        });
        this.cachedSchedule = {
          ...base,
          value: {
            ...base.value,
            frameDependencies,
          },
        };
      } else {
        this.cachedSchedule = base;
      }
      freezeSchedule(this.cachedSchedule);
    }
    return this.cachedSchedule;
  }

  /** Use the trial active when a mix starts, even if the reader predates it. */
  public static soundWork(production?: IAutoMovieProductionReader): IAutoMovieWorkObserver | undefined {
    return production && #work in production
      ? production.#work?.()
      : undefined;
  }

  public sound(): IAutoMovieMixFilmSound.IEventPreparation {
    this.mix ??= productionSound(this, ProductionReader.soundWork(this));
    return structuredClone(this.mix);
  }

  public constructor(
    public readonly bound: IBoundEdit,
    public readonly plays: ReadonlyMap<string, IShotReader>,
    public readonly events: readonly IAutoMovieCompilerFilm.IEvent[],
    public readonly continuity: readonly IAutoMovieProductionReader.IContinuity[] = [],
    public readonly cuts: readonly IAutoMovieFilmCutMeasure[] = [],
    preparationFindings: IFindings = { errors: [], warnings: [] },
    public readonly stages?: IStages,
    public readonly playDependencies?: ReadonlyMap<
      string,
      readonly IAutoMovieCompilerDependency[]
    >,
    textures?: IAutoMovieProductionReader["textures"],
    work?: IAutoMovieCompilerRequest["work"],
  ) {
    this.#work = work;
    if (textures) this.textures = textures;
    this.preparation = structuredClone(preparationFindings);
    this.sequenceId = bound.edit.display.id;
    for (
      const [i, span] of
      [...bound.edit.spans, ...bound.edit.layers].entries()
    )
      this.indices.set(span.entry.entryId, i);
    this.rate = Object.freeze({ ...bound.edit.display.rate });
    this.duration = bound.edit.display.duration;
    if (bound.sequence.ledger)
      this.ledger = structuredClone(bound.sequence.ledger) as IAutoMovieAssetLedger;
  }

  public entryIndex(entryId: string): number | undefined {
    return this.indices.get(entryId);
  }

  public playId(index: number, shotId?: string): string | undefined {
    const entry = spanAt(this.bound.edit, index)?.entry;
    return entry?.type === "play" && (shotId === undefined || entry.play.shotId === shotId)
      ? entry.entryId
      : undefined;
  }

  public staging(
    entryId: string,
  ): ReturnType<IAutoMovieProductionReader["staging"]> {
    const play: IShotReader | undefined = this.plays.get(entryId);
    if (!play) return refuse("film.staging", "edit", ["entryId"], entryId,
      "A play whose shot can be drawn", "The selected entry has no bound play.", "Choose a play entry from this production.");
    const { motion, report } = play.staged;
    return { success: true, value: { motion, report } };
  }

  public stagingLoads(
    entryId: string,
    second: number,
    side: AutoMovieCompilerSide,
  ): ReturnType<IAutoMovieProductionReader["stagingLoads"]> {
    const played: ReturnType<IAutoMovieProductionReader["staging"]> = this.staging(
      entryId,
    );
    if (!played.success) return played;
    const loads = this.plays.get(entryId)!.staged.loads(second, side);
    const { staging } = played.value.motion;
    const project = (
      cause: IAutoMovieCompilerFinding,
    ): IAutoMovieCompilerFinding<AutoMovieFilmFindingKind> =>
      causedFinding(
        "film.stagingLoads",
        cause.kind === "stale" ? "stale" : "service",
        ["entryId"],
        staging,
        cause,
      );
    const warnings = loads.warnings === undefined
      ? {}
      : { warnings: loads.warnings.map(project) };
    return loads.success
      ? { success: true, value: loads.value, ...warnings }
      : {
          success: false,
          value: loads.value,
          errors: loads.errors.map(project),
          ...warnings,
        };
  }

  public project(
    entryId: string,
    interval: IAutoMovieMotionInterval,
  ): ReturnType<IAutoMovieProductionReader["project"]> {
    const index: number | undefined = this.entryIndex(entryId);
    const span: ISpan | undefined = index === undefined
      ? undefined
      : spanAt(this.bound.edit, index);
    if (!span?.entry.play)
      return refuse("film.project", "edit", ["entryId"], entryId, "A retained play",
        "This entry has no source clock.", "Choose a play entry from this production.");
    return projectInterval(span, span.entry.end === this.duration, interval);
  }

  public frame(index: number): ReturnType<IAutoMovieProductionReader["frame"]> {
    if (
      !Number.isSafeInteger(index) ||
      index < 0 ||
      index >= this.bound.edit.count
    )
      return refuse("film.frame", "clock", ["index"], index, "An encoded frame index",
        "This index is outside the schedule.", "Select a frame from the encoded schedule.");
    return this.picture(
      this.bound.edit.boundaries.get(index) ?? frameTime(index, this.bound.edit.display.rate),
      display,
    );
  }

  public read(second: number): ReturnType<IAutoMovieProductionReader["read"]> {
    return this.at(second, display);
  }

  public plan(
    second: number,
    side?: AutoMovieCompilerSide,
  ): ReturnType<IAutoMovieProductionReader["plan"]> {
    return this.at(second, clock, side);
  }

  public layer(
    entryId: string,
    second: number | IRatio,
  ): ReturnType<IAutoMovieProductionReader["layer"]> {
    const at: IFilmResult<IShutter> = this.shutter(entryId, second);
    if (!at.success) return at;
    const { play, filmSecond, shotSecond, side } = at.value;
    const view: IFilmResult<IAutoMovieFilmView> = publish(
      play.read(filmSecond, side),
    );
    return view.success
      ? {
          ...view,
          value: {
            type: "play",
            entryId,
            view: publishView(view.value, shotSecond),
          },
        }
      : view;
  }

  public layerTime(
    entryId: string,
    second: number,
  ): ReturnType<IAutoMovieProductionReader["layerTime"]> {
    const at: IFilmResult<IShutter> = this.shutter(entryId, second);
    if (!at.success) return at;
    const { play, filmSecond, shotSecond, side } = at.value;
    const checked = play.probe
      ? publish(play.probe(filmSecond, side))
      : publish(play.read(filmSecond, side));
    return checked.success ? { ...checked, value: shotSecond } : checked;
  }

  public layerClock(
    entryId: string,
    second: number,
  ): ReturnType<IAutoMovieProductionReader["layerClock"]> {
    const at: IFilmResult<IShutter> = this.shutter(entryId, second);
    if (!at.success) return at;
    const { filmSecond, shotSecond } = at.value;
    return { success: true, value: { filmSecond, shotSecond } };
  }

  /** Invert a screen's shot time before the shutter can clamp it to a cut. */
  public screenClock(entryId: string, source: number): number | null {
    const index = this.entryIndex(entryId);
    const span = index === undefined ? undefined : spanAt(this.bound.edit, index);
    if (!span?.entry.play || !this.plays.has(entryId)) return null;
    const first = localTime(span, span.activeStart);
    const last = localTime(span, span.activeEnd);
    // A held screen can show the closing left limit. Recover the published
    // ratios at both cuts instead of inverting their rounded display times.
    const time = source === displayTime(first) ? span.activeStart
      : source === displayTime(last) ? span.activeEnd
      : outputTime(span, exactSeconds(source));
    if (orderTime(time, span.activeStart) < 0n || orderTime(time, span.activeEnd) > 0n)
      return null;
    const second = displayTime(time);
    if ((second === span.entry.activeEnd && orderTime(time, span.activeEnd) !== 0n) ||
        (second === span.entry.activeStart && orderTime(time, span.activeStart) !== 0n))
      return null;
    const placed = this.layerClock(entryId, second);
    return placed.success && placed.value.shotSecond === source ? second : null;
  }

  public layerCamera(
    entryId: string,
    second: number | IRatio,
  ): ReturnType<IAutoMovieProductionReader["layerCamera"]> {
    const at: IFilmResult<IShutter> = this.shutter(entryId, second);
    if (!at.success) return at;
    const placed: ReturnType<IAutoMovieProductionReader["layerCamera"]> = publish(
      at.value.play.camera(at.value.filmSecond, at.value.side),
    );
    return placed.success
      ? {
          ...placed,
          value: {
            camera: {
              position: { ...placed.value.camera.position },
              rotation: { ...placed.value.camera.rotation },
            },
            projection: { ...placed.value.projection },
          },
        }
      : placed;
  }

  public layerStaged(
    entryId: string,
    second: number | IRatio,
    bodies?: readonly string[],
  ): ReturnType<IAutoMovieProductionReader["layerStaged"]> {
    const at: IFilmResult<IShutter> = this.shutter(entryId, second);
    if (!at.success) return at;
    const { play: { staged }, filmSecond, side } = at.value;
    const { motion } = staged;
    if (filmSecond < motion.interval.start || filmSecond > motion.interval.end)
      return refuse("film.layerStaged", "presentation", ["productionSecond"], second, "A time that the staging of the play reaches",
        "The staging of this play has no pose there.", "Select a time inside the staging.");
    return {
      success: true,
      value: {
        motion,
        sample: bodies === undefined
          ? staged.read(filmSecond, side)
          : staged.read(filmSecond, side, false, bodyNumbers(motion, bodies)),
      },
    };
  }

  /** Where a shutter time falls in a play, held at the ends of its active span. */
  private shutter(entryId: string, second: number | IRatio): IFilmResult<IShutter> {
    const index: number | undefined = this.entryIndex(entryId);
    const span: ISpan | undefined = index === undefined
      ? undefined
      : spanAt(this.bound.edit, index);
    if (!span?.entry.play)
      return refuse("film.layer", "presentation", ["entryId"], entryId, "A known play and finite shutter time",
        "There is no picture for this request.", "Select a play and specify a finite time.");
    const play: IShotReader | undefined = this.plays.get(entryId);
    if (!play) return refuse("film.layer", "presentation", ["entryId"], entryId, "A play whose shot can be drawn",
      "The shot of this play cannot be drawn, so its time is black.", "Correct what the preparation of the film found in this shot.");
    const before = typeof second === "number"
      ? second < span.entry.activeStart
      : orderTime(second, span.activeStart) < 0n;
    const after = typeof second === "number"
      ? second >= span.entry.activeEnd
      : orderTime(second, span.activeEnd) >= 0n;
    const time: IRatio = before
      ? span.activeStart
      : after
        ? span.activeEnd
        : typeof second === "number" ? editInstant(this.bound.edit, second) : second;
    const local: IRatio = localTime(span, time);
    return {
      success: true,
      value: {
        play,
        filmSecond: displayTime(addTime(span.origin, local)),
        shotSecond: displayTime(local),
        side: before ? "right" : after ? "left" : undefined,
      },
    };
  }

  public present(
    second: number,
    side: AutoMovieCompilerSide,
  ): ReturnType<IAutoMovieProductionReader["present"]> {
    return this.at(second, display, side);
  }

  public batch(
    seconds: readonly number[],
  ): ReturnType<IAutoMovieProductionReader["batch"]> {
    return readBatch(
      seconds,
      (second: number): ReturnType<IAutoMovieProductionReader["read"]> =>
        this.read(second),
    );
  }

  private at<View>(
    second: number,
    show: IRead<View>,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<IAutoMovieProductionReader.IFrame<View>> {
    if (
      side === "left" ? second <= 0 || second > this.duration : second < 0 || second >= this.duration
    )
      return refuse("film.read", "presentation", ["second"], second, "An available production instant or limit",
        "The requested side is outside the edit.", "Use the left limit at the closing boundary.");
    return this.picture(editInstant(this.bound.edit, second), show, side);
  }

  /**
   * Mix every picture that is active at a time.
   *
   * One that has no picture then leaves its part black. A time without any picture
   * shows the colour of its gap, or black where a play stands.
   */
  private picture<View>(
    time: IRatio,
    show: IRead<View>,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<IAutoMovieProductionReader.IFrame<View>> {
    const work = this.#work?.();
    work?.debit("operations");
    const active: ISpan[] = activeSpans(this.bound.edit, time, side === "left");
    const productionSecond: number = displayTime(time);
    const first: ISpan = active[0]!;
    const over: ILayerSpan[] = activeLayers(
      this.bound.edit,
      time,
      side === "left",
    );
    const { live, shown, weights, windows } = pictureIdentity(
      active,
      time,
      side === "left",
      over,
    );
    const found: IFindings = { errors: [], warnings: [] };
    const shares: IAutoMovieFilmStack.IShare<View>[] = [];
    for (let i = 0; i < active.length + over.length; ++i) {
      const span = i < active.length ? active[i]! : over[i - active.length]!;
      work?.debit("dependencies");
      const { entryId, play } = span.entry;
      if (!play) continue;
      const reader: IShotReader | undefined = this.plays.get(entryId);
      if (!reader) continue;
      const local: IRatio = localTime(span, time);
      const view: View | null = show(
        reader,
        displayTime(addTime(span.origin, local)),
        side,
        displayTime(local),
        found,
        span,
      );
      const viewport = windows[i];
      if (view)
        shares.push({
          layer: { type: "play", entryId, view },
          weight: weights[i]!,
          ...(viewport && { window: viewport }),
        });
    }
    const { entry } = first;
    const filler: IAutoMovieFilmFiller["filler"] = entry.type === "gap"
      ? { ...entry.filler }
      : { r: 0, g: 0, b: 0, a: 1, hex: null };
    const [outgoing, incoming] = shares;
    const whole: boolean = !over.length && shares.length === active.length;
    const picture: IAutoMovieProductionReader.IFrame<View>["picture"] =
      !outgoing
        ? { type: "gap", entryId: entry.entryId, filler }
        : whole && !incoming
          ? outgoing.layer
          : whole && incoming && shares.length === 2
            ? {
                type: "blend",
                outgoing: outgoing.layer,
                incoming: incoming.layer,
                kind: entry.play!.transition!.kind,
                weights: [outgoing.weight, incoming.weight],
              }
            : {
                type: "stack",
                layers: shares,
                ...(entry.type === "gap" ? { filler: { entryId: entry.entryId, filler, weight: weights[0]! } } : {}),
              };
    // What has no picture is not shown, however much of the time it takes.
    const seen: string | null = shares.some(({ layer }): boolean => layer.entryId === shown) ? shown :
      (shares.reduce<IAutoMovieFilmStack.IShare<View> | null>((most, share) =>
        most && most.weight >= share.weight ? most : share, null)?.layer.entryId ?? null);
    return publish(
      conclude({ productionSecond, live, shown: seen, picture }, found),
    );
  }
}
