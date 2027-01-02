import type { IEdit } from "./IEdit";
import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";

/**
 * Find the spans active at `time`, reversing boundary comparisons for left
 * limits so an exact cut still identifies one unambiguous entry.
 *
 * @reference [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO):
 * the search of the clips at a time
 */
export function activeSpans(edit: IEdit, time: IRatio, left: boolean): ISpan[] {
  function past(edge: IRatio): boolean {
    const sample: bigint = time.n * edge.d;
    const boundary: bigint = edge.n * time.d;
    return left ? sample > boundary : sample >= boundary;
  }
  let lo: number = 0;
  let hi: number = edit.spans.length;
  while (lo < hi) {
    const mid: number = Math.floor((lo + hi) / 2);
    if (past(edit.spans[mid]!.activeEnd)) lo = mid + 1;
    else hi = mid;
  }
  const active: ISpan[] = [];
  while (lo < edit.spans.length && past(edit.spans[lo]!.activeStart))
    active.push(edit.spans[lo++]!);
  return active;
}
