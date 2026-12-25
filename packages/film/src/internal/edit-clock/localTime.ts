import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { addTime } from "./addTime";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";

/** Convert an edit clock time into the local clock of a span. */
export function localTime(span: ISpan, time: IRatio): IRatio {
  return addTime(
    span.offset,
    scaleTime(subtractTime(time, span.start), span.speed),
  );
}
