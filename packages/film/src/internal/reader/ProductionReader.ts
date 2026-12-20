import type {
  AutoMovieCompilerSide, IAutoMovieCompilerFilm, IAutoMovieFilmLayer, IAutoMovieFilmView, IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader, IAutoMovieMixFilmSound, IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IBoundEdit } from "../binding/IBoundEdit";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { activeSpans } from "../edit-clock/activeSpans";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { frameTime } from "../edit-clock/frameTime";
import { localTime } from "../edit-clock/localTime";
import { pictureIdentity } from "../edit-clock/pictureIdentity";
import type { IShotReader } from "./IShotReader";
import { editInstant } from "./editInstant";
import { publishView } from "./publishView";
import { productionSound } from "./productionSound";
import { projectInterval } from "./projectInterval";
import { readBatch } from "./readBatch";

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
  ) {
    this.sequenceId = bound.edit.display.id;
    for (const [i, span] of bound.edit.spans.entries()) this.indices.set(span.entry.entryId, i);
    this.rate = { ...bound.edit.display.rate };
    this.duration = bound.edit.display.duration;
  }

  public entryIndex(entryId: string): number | undefined {
    return this.indices.get(entryId);
  }

  public playId(index: number, shotId?: string): string | undefined {
    const entry = this.bound.edit.spans[index]?.entry;
    return entry?.type === "play" && (shotId === undefined || entry.play.shotId === shotId)
      ? entry.entryId : undefined;
  }

  public performance(entryId: string): ReturnType<IAutoMovieProductionReader["performance"]> {
    const play: IShotReader | undefined = this.plays.get(entryId);
    if (!play) return refuse("film.performance", "edit", ["entryId"], entryId,
      "A retained play", "The selected entry has no bound performance.",
      "Choose a play entry from this production.");
    return { success: true, value: play.original };
  }

  public project(entryId: string, interval: IAutoMovieMotionInterval): ReturnType<IAutoMovieProductionReader["project"]> {
    const index: number | undefined = this.entryIndex(entryId);
    const spans: readonly ISpan[] = this.bound.edit.spans;
    const span: ISpan | undefined = index === undefined ? undefined : spans[index];
    if (!span?.entry.play)
      return refuse("film.project", "edit", ["entryId"], entryId, "A retained play",
        "This entry has no source clock.", "Choose a play entry from this production.");
    return projectInterval(span, index === spans.length - 1, interval);
  }

  public frame(index: number): ReturnType<IAutoMovieProductionReader["frame"]> {
    if (!Number.isSafeInteger(index) || index < 0 || index >= this.bound.edit.count)
      return refuse("film.frame", "clock", ["index"], index, "An encoded frame index",
        "This index is outside the schedule.", "Select a frame from the encoded schedule.");
    return this.picture(this.bound.edit.boundaries.get(index) ?? frameTime(index, this.bound.edit.display.rate));
  }

  public read(second: number): ReturnType<IAutoMovieProductionReader["read"]> {
    return this.at(second);
  }

  public layer(entryId: string, second: number): ReturnType<IAutoMovieProductionReader["layer"]> {
    const index: number | undefined = this.entryIndex(entryId);
    const span: ISpan | undefined = index === undefined ? undefined : this.bound.edit.spans[index];
    if (!Number.isFinite(second) || !span?.entry.play)
      return refuse("film.layer", "presentation", ["entryId"], entryId, "A known play and finite shutter time",
        "There is no picture for this request.", "Select a play and specify a finite time.");
    const before: boolean = second < span.entry.activeStart;
    const after: boolean = second >= span.entry.activeEnd;
    const time: IRatio = before ? span.activeStart : after ? span.activeEnd : editInstant(this.bound.edit, second);
    const local: IRatio = localTime(span, time);
    const view: IFilmResult<IAutoMovieFilmView> = this.plays.get(entryId)!.read(
      displayTime(addTime(span.origin, local)), before ? "right" : after ? "left" : undefined);
    return view.success ? { success: true, value: { type: "play", entryId,
      view: publishView(view.value, displayTime(local)) } } : view;
  }

  public present(second: number, side: AutoMovieCompilerSide): ReturnType<IAutoMovieProductionReader["present"]> {
    return this.at(second, side);
  }

  public batch(seconds: readonly number[]): ReturnType<IAutoMovieProductionReader["batch"]> {
    return readBatch(seconds, (second: number): ReturnType<IAutoMovieProductionReader["read"]> => this.read(second));
  }

  private at(second: number, side?: AutoMovieCompilerSide): ReturnType<IAutoMovieProductionReader["read"]> {
    if (!(side === "left" ? second > 0 && second <= this.duration : second >= 0 && second < this.duration))
      return refuse("film.read", "presentation", ["second"], second, "An available production instant or limit",
        "The requested side is outside the edit.", "Use the left limit at the closing boundary.");
    return this.picture(editInstant(this.bound.edit, second), side);
  }

  private picture(time: IRatio, side?: AutoMovieCompilerSide): ReturnType<IAutoMovieProductionReader["read"]> {
    const active: ISpan[] = activeSpans(this.bound.edit, time, side === "left");
    const productionSecond: number = displayTime(time);
    const first: ISpan = active[0]!;
    const { live, shown, weights } = pictureIdentity(active, time, side === "left");
    if (first.entry.type === "gap") return { success: true, value: {
      productionSecond, live, shown, picture: { type: "gap", entryId: first.entry.entryId, filler: { ...first.entry.filler } },
    } };
    const layers: IAutoMovieFilmLayer[] = [];
    for (const span of active) {
      const local: IRatio = localTime(span, time);
      const entryId: string = span.entry.entryId;
      const view: IFilmResult<IAutoMovieFilmView> =
        this.plays.get(entryId)!.read(displayTime(addTime(span.origin, local)), side);
      if (!view.success) return view;
      layers.push({ type: "play", entryId, view: publishView(view.value, displayTime(local)) });
    }
    const outgoing: IAutoMovieFilmLayer = layers[0]!;
    if (layers.length === 1) return { success: true, value: { productionSecond, live, shown, picture: outgoing } };
    return { success: true, value: { productionSecond, live, shown, picture: {
      type: "blend", outgoing, incoming: layers[1]!, kind: first.entry.play.transition!.kind,
      weights,
    } } };
  }
}
