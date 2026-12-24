import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";
import { addTime } from "./addTime";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";

export function outputTime(span: ISpan, local: IRatio): IRatio {
  return addTime(
    span.start,
    scaleTime(subtractTime(local, span.offset), {
      n: span.speed.d,
      d: span.speed.n,
    }),
  );
}
