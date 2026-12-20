import type {
  AutoMovieCompilerSide, IAutoMovieCompilerFilm, IAutoMovieFilmLayer, IAutoMovieFilmView, IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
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
import { scaleTime } from "../edit-clock/scaleTime";
import { subtractTime } from "../edit-clock/subtractTime";
import type { IShotReader } from "./IShotReader";
import { editInstant } from "./editInstant";

export class ProductionReader implements IAutoMovieProductionReader {
  public readonly type = "production";
  public readonly sequenceId: string;
  public readonly rate: IAutoMovieProductionFrameRate;
  public readonly duration: number;

  public constructor(
    public readonly bound: IBoundEdit,
    public readonly plays: ReadonlyMap<string, IShotReader>,
    public readonly events: readonly IAutoMovieCompilerFilm.IEvent[],
  ) {
    this.sequenceId = bound.edit.display.id;
    this.rate = { ...bound.edit.display.rate };
    this.duration = bound.edit.display.duration;
  }

  public frame(index: number): ReturnType<IAutoMovieProductionReader["frame"]> {
    if (!Number.isSafeInteger(index) || index < 0 || index >= this.bound.edit.count)
      return refuse("film.frame", "clock", ["index"], index, "An encoded frame index",
        "This index is outside the schedule.", "Select a frame from the encoded schedule.");
    return this.picture(frameTime(index, this.bound.edit.display.rate));
  }

  public read(second: number): ReturnType<IAutoMovieProductionReader["read"]> {
    return this.at(second);
  }

  public present(second: number, side: AutoMovieCompilerSide): ReturnType<IAutoMovieProductionReader["present"]> {
    return this.at(second, side);
  }

  public batch(seconds: readonly number[]): ReturnType<IAutoMovieProductionReader["batch"]> {
    return seconds.map((second: number): ReturnType<IAutoMovieProductionReader["read"]> => this.read(second));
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
    if (first.entry.type === "gap") return { success: true, value: {
      productionSecond, picture: { type: "gap", entryId: first.entry.entryId, filler: { ...first.entry.filler } },
    } };
    const layers: IAutoMovieFilmLayer[] = [];
    for (const span of active) {
      const local: IRatio = localTime(span, time);
      const entryId: string = span.entry.entryId;
      const view: IFilmResult<IAutoMovieFilmView> =
        this.plays.get(entryId)!.read(displayTime(addTime(span.origin, local)), side);
      if (!view.success) return view;
      layers.push({ type: "play", entryId, view: structuredClone({ ...view.value, shotSecond: displayTime(local) }) });
    }
    const outgoing: IAutoMovieFilmLayer = layers[0]!;
    if (layers.length === 1) return { success: true, value: { productionSecond, picture: outgoing } };
    const begin: IRatio = active[1]!.activeStart;
    const duration: IRatio = subtractTime(first.activeEnd, begin);
    const progress: number = displayTime(scaleTime(subtractTime(time, begin), { n: duration.d, d: duration.n }));
    return { success: true, value: { productionSecond, picture: {
      type: "blend", outgoing, incoming: layers[1]!, kind: first.entry.play.transition!.kind,
      weights: [1 - progress, progress],
    } } };
  }
}
