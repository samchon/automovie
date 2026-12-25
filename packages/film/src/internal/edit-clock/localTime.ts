import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { addTime } from "./addTime";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";

// Olive 7e0e94abf661 app/node/block/clip/clip.cpp:155–224.
/**
 * @reference [Olive](https://github.com/olive-editor/olive): the time within a clip,
 * its principle alone
 */
export function localTime(span: ISpan, time: IRatio): IRatio {
  return addTime(
    span.offset,
    scaleTime(subtractTime(time, span.start), span.speed),
  );
}
