import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieSequenceShot,
} from "@automovie/interface";

import type { IRatio } from "./IRatio";
import type { ISourceEvent } from "./ISourceEvent";
import type { ISourceRange } from "./ISourceRange";
import { addTime } from "./addTime";
import { exactSeconds } from "./exactSeconds";
import { orderTime } from "./orderTime";
import { subtractTime } from "./subtractTime";

/**
 * The part of a shot that a trim selects, on the shot clock.
 *
 * What a trim asks beyond the shot is left out. A trim that selects nothing gives
 * the whole shot, and an event that is not there gives the end of the shot on its
 * side. `reason` then says what is wrong with the trim, and is null otherwise.
 */
export function centralRange(
  trim: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot>["trim"],
  { start, end, events }: ISourceRange,
): { readonly offset: IRatio; readonly limit: IRatio; readonly reason: string | null } {
  const zero: IRatio = exactSeconds(0);
  const length: IRatio = subtractTime(end, start);
  if (!trim) return { offset: zero, limit: length, reason: null };
  let offset: IRatio = zero;
  let limit: IRatio = length;
  let reason: string | null = null;
  if (trim.type === "seconds") {
    offset = exactSeconds(trim.start);
    limit = addTime(offset, exactSeconds(trim.duration));
  } else {
    let first: ISourceEvent | undefined;
    let last: ISourceEvent | undefined;
    let duplicateStart: boolean = false;
    let duplicateEnd: boolean = false;
    for (let i: number = 0; i < events.length; ++i) {
      const event: ISourceEvent = events[i]!;
      const id: string = event.id;
      if (id === trim.start) {
        if (first === undefined) first = event;
        else duplicateStart = true;
      }
      if (id === trim.end) {
        if (last === undefined) last = event;
        else duplicateEnd = true;
      }
    }
    if (first) offset = first.second;
    if (last) limit = last.second;
    if (!first || !last || duplicateStart || duplicateEnd)
      reason =
        "Each boundary must name one event of the shot. The shot is taken from its begin, or to its end, where it does not.";
  }
  const early: boolean = offset.n < 0n;
  const late: boolean = orderTime(length, limit) < 0n;
  if (early) offset = zero;
  if (late) limit = length;
  if (orderTime(limit, offset) <= 0n) return { offset: zero, limit: length,
    reason: "The trim reverses time or selects nothing of the shot. The whole shot is taken." };
  if (early || late)
    reason = "The trim leaves the source. The part inside the shot is taken.";
  return { offset, limit, reason };
}
