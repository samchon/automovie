import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { frameTime } from "../edit-clock/frameTime";
import { subtractTime } from "../edit-clock/subtractTime";

/** The time of a frame, or null when the frame lies outside the visible part of the play. */
export function heardAt(edit: IEdit, span: ISpan, frame: number): IRatio | null {
  const time: IRatio = edit.boundaries.get(frame) ??
    frameTime(frame, edit.display.rate);
  return subtractTime(time, span.activeStart).n < 0n || subtractTime(time, span.activeEnd).n >= 0n
    ? null
    : time;
}
