import type {
  AutoMovieCompilerSide, IAutoMovieCompilerFilm, IAutoMovieFilmLayer, IAutoMovieFilmView, IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader, IAutoMovieMixFilmSound, IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IBoundEdit } from "../binding/IBoundEdit";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { ILayerSpan } from "../edit-clock/ILayerSpan";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { activeLayers } from "../edit-clock/activeLayers";
import { activeSpans } from "../edit-clock/activeSpans";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { frameTime } from "../edit-clock/frameTime";
import { localTime } from "../edit-clock/localTime";
import { pictureIdentity } from "../edit-clock/pictureIdentity";
import { spanAt } from "../edit-clock/spanAt";
import type { IShotReader } from "./IShotReader";
import { editInstant } from "./editInstant";
import { publishView } from "./publishView";
import { productionSound } from "./productionSound";
import { projectInterval } from "./projectInterval";
import { readBatch } from "./readBatch";

function clock(view: IAutoMovieFilmView, shotSecond: number): IAutoMovieProductionReader.IClock {
  return { shotId: view.shotId, shotSecond };
}

/** A play at one shutter time. */
interface IShutter extends IAutoMovieProductionReader.ILayerClock {
  readonly play: IShotReader;
  readonly side: AutoMovieCompilerSide | undefined;
}

export class ProductionReader implements IAutoMovieProductionReader {
  private mix: IAutoMovieMixFilmSound.IEventPreparation | undefined;
  private readonly indices: Map<string, number> = new Map();
  public readonly type = "production";
  public readonly sequenceId: string;
  public readonly rate: IAutoMovieProductionFrameRate;
  public readonly duration: number;

  public get layout(): IAutoMovieProductionReader["layout"] {
    return structuredClone(this.bound.edit.display);
  }

  public sound(): IAutoMovieMixFilmSound.IEventPreparation {
    this.mix ??= productionSound(this);
    return structuredClone(this.mix);
  }

  public constructor(
    public readonly bound: IBoundEdit,
    public readonly plays: ReadonlyMap<string, IShotReader>,
    public readonly events: readonly IAutoMovieCompilerFilm.IEvent[],
    public readonly continuity: readonly IAutoMovieProductionReader.IContinuity[] = [],
  ) {
    this.sequenceId = bound.edit.display.id;
    for (const [i, span] of [...bound.edit.spans, ...bound.edit.layers].entries()) this.indices.set(span.entry.entryId, i);
    this.rate = { ...bound.edit.display.rate };
    this.duration = bound.edit.display.duration;
  }

  public entryIndex(entryId: string): number | undefined {
    return this.indices.get(entryId);
  }

  public playId(index: number, shotId?: string): string | undefined {
    const entry = spanAt(this.bound.edit, index)?.entry;
    return entry?.type === "play" && (shotId === undefined || entry.play.shotId === shotId)
      ? entry.entryId : undefined;
  }

  public performance(entryId: string): ReturnType<IAutoMovieProductionReader["performance"]> {
    const play: IShotReader | undefined = this.plays.get(entryId);
    if (!play) return refuse("film.performance", "edit", ["entryId"], entryId,
      "A retained play", "The selected entry has no bound performance.",
      "Choose a play entry from this production.");
    if (play.staged) return refuse("film.performance", "edit", ["entryId"], entryId,
      "A play whose scene names a performance", "The scene of this play names a staging, which has no performance.",
      "Choose a play of a performed scene, or read the motion of the staging.");
    return { success: true, value: play.original };
  }

  public staging(entryId: string): ReturnType<IAutoMovieProductionReader["staging"]> {
    const play: IShotReader | undefined = this.plays.get(entryId);
    if (!play?.staged) return refuse("film.staging", "edit", ["entryId"], entryId,
      "A play whose scene names a staging", play ? "The scene of this play names a performance." : "The selected entry has no bound play.",
      play ? "Read the performance of this play." : "Choose a play entry from this production.");
    const { motion, report } = play.staged;
    return { success: true, value: { motion, report } };
  }

  public project(entryId: string, interval: IAutoMovieMotionInterval): ReturnType<IAutoMovieProductionReader["project"]> {
    const index: number | undefined = this.entryIndex(entryId);
    const span: ISpan | undefined = index === undefined ? undefined : spanAt(this.bound.edit, index);
    if (!span?.entry.play)
      return refuse("film.project", "edit", ["entryId"], entryId, "A retained play",
        "This entry has no source clock.", "Choose a play entry from this production.");
    return projectInterval(span, span.entry.end === this.duration, interval);
  }

  public frame(index: number): ReturnType<IAutoMovieProductionReader["frame"]> {
    if (!Number.isSafeInteger(index) || index < 0 || index >= this.bound.edit.count)
      return refuse("film.frame", "clock", ["index"], index, "An encoded frame index",
        "This index is outside the schedule.", "Select a frame from the encoded schedule.");
    return this.picture(this.bound.edit.boundaries.get(index) ?? frameTime(index, this.bound.edit.display.rate), publishView);
  }

  public read(second: number): ReturnType<IAutoMovieProductionReader["read"]> {
    return this.at(second, publishView);
  }

  public plan(second: number, side?: AutoMovieCompilerSide): ReturnType<IAutoMovieProductionReader["plan"]> {
    return this.at(second, clock, side);
  }

  public layer(entryId: string, second: number): ReturnType<IAutoMovieProductionReader["layer"]> {
    const at: IFilmResult<IShutter> = this.shutter(entryId, second);
    if (!at.success) return at;
    const { play, filmSecond, shotSecond, side } = at.value;
    const view: IFilmResult<IAutoMovieFilmView> = play.read(filmSecond, side);
    return view.success
      ? { success: true, value: { type: "play", entryId, view: publishView(view.value, shotSecond) } } : view;
  }

  public layerTime(entryId: string, second: number): ReturnType<IAutoMovieProductionReader["layerTime"]> {
    const at: IFilmResult<IShutter> = this.shutter(entryId, second);
    if (!at.success) return at;
    const { play, filmSecond, shotSecond, side } = at.value;
    const view: IFilmResult<IAutoMovieFilmView> = play.read(filmSecond, side);
    return view.success ? { success: true, value: shotSecond } : view;
  }

  public layerClock(entryId: string, second: number): ReturnType<IAutoMovieProductionReader["layerClock"]> {
    const at: IFilmResult<IShutter> = this.shutter(entryId, second);
    if (!at.success) return at;
    const { filmSecond, shotSecond } = at.value;
    return { success: true, value: { filmSecond, shotSecond } };
  }

  public layerCamera(entryId: string, second: number): ReturnType<IAutoMovieProductionReader["layerCamera"]> {
    const at: IFilmResult<IShutter> = this.shutter(entryId, second);
    if (!at.success) return at;
    const placed: ReturnType<IShotReader["camera"]> = at.value.play.camera(at.value.filmSecond, at.value.side);
    return placed.success ? { success: true, value: structuredClone(placed.value) } : placed;
  }

  /** Where a shutter time falls in a play, held at the ends of its active span. */
  private shutter(entryId: string, second: number): IFilmResult<IShutter> {
    const index: number | undefined = this.entryIndex(entryId);
    const span: ISpan | undefined = index === undefined ? undefined : spanAt(this.bound.edit, index);
    if (!span?.entry.play)
      return refuse("film.layer", "presentation", ["entryId"], entryId, "A known play and finite shutter time",
        "There is no picture for this request.", "Select a play and specify a finite time.");
    const before: boolean = second < span.entry.activeStart;
    const after: boolean = second >= span.entry.activeEnd;
    const time: IRatio = before ? span.activeStart : after ? span.activeEnd : editInstant(this.bound.edit, second);
    const local: IRatio = localTime(span, time);
    return { success: true, value: {
      play: this.plays.get(entryId)!, filmSecond: displayTime(addTime(span.origin, local)), shotSecond: displayTime(local),
      side: before ? "right" : after ? "left" : undefined,
    } };
  }

  public present(second: number, side: AutoMovieCompilerSide): ReturnType<IAutoMovieProductionReader["present"]> {
    return this.at(second, publishView, side);
  }

  public batch(seconds: readonly number[]): ReturnType<IAutoMovieProductionReader["batch"]> {
    return readBatch(seconds, (second: number): ReturnType<IAutoMovieProductionReader["read"]> => this.read(second));
  }

  private at<View>(
    second: number,
    publish: (view: IAutoMovieFilmView, local: number) => View,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<IAutoMovieProductionReader.IFrame<View>> {
    if (side === "left" ? second <= 0 || second > this.duration : second < 0 || second >= this.duration)
      return refuse("film.read", "presentation", ["second"], second, "An available production instant or limit",
        "The requested side is outside the edit.", "Use the left limit at the closing boundary.");
    return this.picture(editInstant(this.bound.edit, second), publish, side);
  }

  private picture<View>(
    time: IRatio,
    publish: (view: IAutoMovieFilmView, local: number) => View,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<IAutoMovieProductionReader.IFrame<View>> {
    const active: ISpan[] = activeSpans(this.bound.edit, time, side === "left");
    const productionSecond: number = displayTime(time);
    const first: ISpan = active[0]!;
    const over: ILayerSpan[] = activeLayers(this.bound.edit, time, side === "left");
    const { live, shown, weights } = pictureIdentity(active, time, side === "left", over);
    if (first.entry.type === "gap" && !over.length) return { success: true, value: {
      productionSecond, live, shown, picture: { type: "gap", entryId: first.entry.entryId, filler: { ...first.entry.filler } },
    } };
    const layers: IAutoMovieFilmLayer<View>[] = [];
    const gap: boolean = first.entry.type === "gap";
    for (const span of [...(gap ? [] : active), ...over]) {
      const local: IRatio = localTime(span, time);
      const entryId: string = span.entry.entryId;
      const view: IFilmResult<IAutoMovieFilmView> =
        this.plays.get(entryId)!.read(displayTime(addTime(span.origin, local)), side);
      if (!view.success) return view;
      layers.push({ type: "play", entryId, view: publish(view.value, displayTime(local)) });
    }
    const outgoing: IAutoMovieFilmLayer<View> = layers[0]!;
    if (layers.length > 2 || over.length) return { success: true, value: { productionSecond, live, shown, picture: {
      type: "stack",
      ...(first.entry.type === "gap" ? { filler: {
        entryId: first.entry.entryId, filler: { ...first.entry.filler }, weight: weights[0]! } } : {}),
      layers: layers.map((layer: IAutoMovieFilmLayer<View>, i: number) => ({ layer, weight: weights[gap ? i + 1 : i]! })),
    } } };
    if (layers.length === 1) return { success: true, value: { productionSecond, live, shown, picture: outgoing } };
    return { success: true, value: { productionSecond, live, shown, picture: {
      type: "blend", outgoing, incoming: layers[1]!, kind: first.entry.play!.transition!.kind,
      weights: [weights[0]!, weights[1]!],
    } } };
  }
}
