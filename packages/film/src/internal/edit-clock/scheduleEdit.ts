import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import type { IEdit } from "./IEdit";
import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { activeSpans } from "./activeSpans";
import { addTime } from "./addTime";
import { displayTime } from "./displayTime";
import { editMetadata } from "./editMetadata";
import { frameTime } from "./frameTime";
import { localTime } from "./localTime";
import { pictureIdentity } from "./pictureIdentity";

export function scheduleEdit(edit: IEdit): ReturnType<IAutoMovieCompilerFilm["schedule"]> {
  if (edit.count > 0xffffffff)
    return { success: false, value: null, errors: [filmFinding(
      "film.schedule", "clock", ["frames"], edit.count, "An addressable array of frames",
      "The encoded schedule exceeds the maximum array length.", "Request a shorter edit.",
    )] };
  const frames: IAutoMovieCompilerFilm.IFrame[] = [];
  for (let index: number = 0; index < edit.count; ++index) {
    const t: IRatio = edit.boundaries.get(index) ?? frameTime(index, edit.display.rate);
    const active: ISpan[] = activeSpans(edit, t, false);
    const first: string = active[0]!.entry.entryId;
    const sources: IAutoMovieCompilerFilm.ISource[] = [];
    for (const span of active) {
      if (!span.entry.play) continue;
      const second: IRatio = localTime(span, t);
      sources.push({ entryId: span.entry.entryId, shotId: span.entry.play.shotId,
        shotSecond: displayTime(second), filmSecond: displayTime(addTime(span.origin, second)) });
    }
    const { live, shown, transition } = pictureIdentity(active, t, false);
    frames.push({ index, productionSecond: displayTime(t), sources, live, shown, transition,
      entries: active[1] ? [first, active[1].entry.entryId] : [first] });
  }
  return { success: true, value: { rate: { ...edit.display.rate }, frames, terminal: edit.display.duration, ...editMetadata(edit) } };
}
