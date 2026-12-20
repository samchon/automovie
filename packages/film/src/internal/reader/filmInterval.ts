import type { ISpan } from "../edit-clock/ISpan";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { localTime } from "../edit-clock/localTime";

export function filmInterval(span: ISpan): readonly [number, number] {
  return [
    displayTime(addTime(span.origin, localTime(span, span.activeStart))),
    displayTime(addTime(span.origin, localTime(span, span.activeEnd))),
  ];
}
