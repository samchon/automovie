import type {
  IAutoMovieCompilerFilm,
  IAutoMovieMotionTakeAnchor,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import { refuse } from "../diagnostics/refuse";
import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { activeSpans } from "../edit-clock/activeSpans";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { localTime } from "../edit-clock/localTime";
import { editInstant } from "../reader/editInstant";

export function resolveAnchor(
  edit: IEdit,
  selection: string | number | undefined,
  second: number,
  side?: IAutoMovieMotionTakeAnchor["side"],
): ReturnType<IAutoMovieCompilerFilm["anchor"]> {
  function fail(reason: string): ReturnType<typeof refuse> {
    return refuse(
      "film.anchor",
      "take",
      ["outputSeconds"],
      second,
      "One active play at this side",
      reason,
      "Select a play by entry and specify before or after at a hard cut.",
    );
  }
  if (second < 0 || second > edit.display.duration)
    return fail("take-anchor: output outside the production");
  const time: IRatio = editInstant(edit, second);
  const candidates: Set<ISpan> = new Set();
  for (const left of side === undefined ? [true, false] : [side === "before"])
    for (const span of activeSpans(edit, time, left)) {
      if (selection !== undefined && (typeof selection === "string" ?
        span.entry.entryId !== selection : edit.spans[selection] !== span)) continue;
      candidates.add(span);
    }
  const [span] = candidates;
  if (candidates.size !== 1 || !span?.entry.play)
    return fail("take-anchor: ambiguous or absent play");
  const closing: boolean = span.entry.activeEnd === second;
  const local: IRatio = localTime(span, time);
  const shotSecond: number = displayTime(local);
  const shotId: string = span.entry.play.shotId;
  return {
    success: true,
    value: {
      entryId: span.entry.entryId,
      shotId,
      shotSecond,
      filmSecond: displayTime(addTime(span.origin, local)),
      saved: {
        entry: edit.spans.indexOf(span),
        sequence: edit.display.id,
        shot: shotId,
        outputSeconds: second,
        sourceSeconds: shotSecond,
        side: closing ? "before" : "after",
      },
    },
    ...(side === "before" && !closing ? { warnings: [filmFinding("film.anchor", "take", ["side"], side,
      "The side before only at the end of a play", "take-anchor: the play goes on at this second, so both sides are one. It is read as after.",
      "Ask for after, or leave the side out.")] } : {}),
  };
}
