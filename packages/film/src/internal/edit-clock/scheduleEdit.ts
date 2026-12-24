import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import type { IEdit } from "./IEdit";
import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { activeLayers } from "./activeLayers";
import { activeSpans } from "./activeSpans";
import { addTime } from "./addTime";
import { displayTime } from "./displayTime";
import { editMetadata } from "./editMetadata";
import { frameTime } from "./frameTime";
import { localTime } from "./localTime";
import { pictureIdentity } from "./pictureIdentity";
import { subtractTime } from "./subtractTime";

export function scheduleEdit(
  edit: IEdit,
): ReturnType<IAutoMovieCompilerFilm["schedule"]> {
  if (edit.count > 0xffffffff)
    return { success: false, value: null, errors: [filmFinding(
      "film.schedule", "clock", ["frames"], edit.count, "An addressable array of frames",
      "The encoded schedule exceeds the maximum array length.", "Request a shorter edit.",
    )] };
  const frames: IAutoMovieCompilerFilm.IFrame[] = [];
  const deliveredCut: IAutoMovieCompilerFilm.ICutEntry[] = [];
  let firstLive: number = 0;
  function close(end: number): void {
    const span: ISpan = edit.spans[deliveredCut.length]!;
    deliveredCut.push({
      ...structuredClone(span.entry),
      liveFrames: [firstLive, end],
    });
    firstLive = end;
  }
  for (let index: number = 0; index < edit.count; ++index) {
    const t: IRatio = edit.boundaries.get(index) ??
      frameTime(index, edit.display.rate);
    while (
      deliveredCut.length < edit.spans.length &&
      subtractTime(t, edit.spans[deliveredCut.length]!.end).n >= 0n
    )
      close(index);
    const plays: ISpan[] = activeSpans(edit, t, false);
    const layers: ILayerSpan[] = activeLayers(edit, t, false);
    const active: readonly ISpan[] = [...plays, ...layers];
    const entries: [string, ...string[]] = [active[0]!.entry.entryId];
    for (const { entry } of active.slice(1)) entries.push(entry.entryId);
    const sources: IAutoMovieCompilerFilm.ISource[] = [];
    for (const span of active) {
      if (!span.entry.play) continue;
      const second: IRatio = localTime(span, t);
      sources.push({
        entryId: span.entry.entryId,
        shotId: span.entry.play.shotId,
        shotSecond: displayTime(second),
        filmSecond: displayTime(addTime(span.origin, second)),
      });
    }
    const { live, shown, transition, weights } = pictureIdentity(
      plays,
      t,
      false,
      layers,
    );
    frames.push({
      index,
      productionSecond: displayTime(t),
      sources,
      live,
      shown,
      transition,
      entries,
      ...(plays.length > 2 || layers.length ? { weights } : {}),
    });
  }
  while (deliveredCut.length < edit.spans.length) close(edit.count);
  return {
    success: true,
    value: {
      rate: { ...edit.display.rate },
      frames,
      deliveredCut,
      terminal: edit.display.duration,
      ...editMetadata(edit),
    },
  };
}
