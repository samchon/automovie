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
import { orderTime } from "./orderTime";
import { outputTime } from "./outputTime";
import { subtractTime } from "./subtractTime";

export function editMetadata(edit: IEdit): {
  transitionSpans: IAutoMovieSequenceRenderTransitionSpan[];
  editorialMarkers: IAutoMoviePlaybackEditorialMarker[];
} {
  const transitionSpans: IAutoMovieSequenceRenderTransitionSpan[] = [];
  const editorialMarkers: IAutoMoviePlaybackEditorialMarker[] = [];
  // Binding filters the list per occurrence but retains each source marker.
  const times = new Map<IAutoMovieEditorialMarker, readonly [IRatio, IRatio]>();
  for (const [entry, span] of edit.spans.entries()) {
    if (!span.entry.play) continue;
    const previous: ISpan | undefined = edit.spans[entry - 1];
    const shot: string = span.entry.play.shotId;
    if (previous?.entry.play?.transition)
      transitionSpans.push({ entry, from: previous.entry.play.shotId, to: shot, kind: previous.entry.play.transition.kind,
        start: span.entry.activeStart, end: previous.entry.activeEnd,
        duration: displayTime(subtractTime(previous.activeEnd, span.activeStart)) });
    if (!span.markers?.length) continue;
    const first: IRatio = localTime(span, span.activeStart);
    const last: IRatio = localTime(span, span.activeEnd);
    for (const marker of span.markers) {
      const point: boolean = marker.startSeconds === marker.endSeconds;
      let range = times.get(marker);
      if (range === undefined) {
        const start: IRatio = exactSeconds(marker.startSeconds);
        range = [start, point ? start : exactSeconds(marker.endSeconds)];
        times.set(marker, range);
      }
      const [begin, end] = range;
      if (orderTime(begin, last) >= 0n ||
        (point ? orderTime(end, first) < 0n : orderTime(end, first) <= 0n)) continue;
      const a: IRatio = orderTime(begin, first) < 0n ? first : begin;
      const b: IRatio = orderTime(end, last) > 0n ? last : end;
      editorialMarkers.push({
        ...marker,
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
