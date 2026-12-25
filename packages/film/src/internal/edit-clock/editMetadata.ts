import type {
  IAutoMovieEditorialMarker,
  IAutoMoviePlaybackEditorialMarker,
  IAutoMovieSequenceRenderTransitionSpan,
} from "@automovie/interface";

import type { IEdit } from "./IEdit";
import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { displayTime } from "./displayTime";
import { exactSeconds } from "./exactSeconds";
import { localTime } from "./localTime";
import { outputTime } from "./outputTime";
import { subtractTime } from "./subtractTime";

export function editMetadata(edit: IEdit): {
  transitionSpans: IAutoMovieSequenceRenderTransitionSpan[];
  editorialMarkers: IAutoMoviePlaybackEditorialMarker[];
} {
  const transitionSpans: IAutoMovieSequenceRenderTransitionSpan[] = [];
  const editorialMarkers: IAutoMoviePlaybackEditorialMarker[] = [];
  for (const [entry, span] of edit.spans.entries()) {
    if (!span.entry.play) continue;
    const previous: ISpan | undefined = edit.spans[entry - 1];
    const shot: string = span.entry.play.shotId;
    if (previous?.entry.play?.transition)
      transitionSpans.push({ entry, from: previous.entry.play.shotId, to: shot, kind: previous.entry.play.transition.kind,
        start: span.entry.activeStart, end: previous.entry.activeEnd,
        duration: displayTime(subtractTime(previous.activeEnd, span.activeStart)) });
    const first: IRatio = localTime(span, span.activeStart);
    const last: IRatio = localTime(span, span.activeEnd);
    for (const marker of span.markers ?? []) {
      const begin: IRatio = exactSeconds(marker.startSeconds);
      const end: IRatio = exactSeconds(marker.endSeconds);
      const point: boolean = marker.startSeconds === marker.endSeconds;
      if (subtractTime(begin, last).n >= 0n ||
        (point ? subtractTime(end, first).n < 0n : subtractTime(end, first).n <= 0n)) continue;
      const a: IRatio = subtractTime(begin, first).n < 0n ? first : begin;
      const b: IRatio = subtractTime(end, last).n > 0n ? last : end;
      const source: IAutoMovieEditorialMarker = { ...marker };
      editorialMarkers.push({
        ...source,
        entry,
        shot,
        retainedStartSeconds: displayTime(a),
        retainedEndSeconds: displayTime(b),
        outputStartSeconds: displayTime(outputTime(span, a)),
        outputEndSeconds: displayTime(outputTime(span, b)),
      });
    }
  }
  return { transitionSpans, editorialMarkers };
}
