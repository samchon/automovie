import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameIndex } from "../edit-clock/frameIndex";
import { frameTime } from "../edit-clock/frameTime";

// Recover published edit boundaries before exact half-open comparisons.
export function editInstant(
  edit: Omit<IEdit, "layers">,
  second: number,
): IRatio {
  if (second === edit.display.duration)
    return edit.spans[edit.spans.length -
    1]!.end;
  let lo: number = 0;
  let hi: number = edit.spans.length;
  while (lo < hi) {
    const mid: number = Math.floor((lo + hi) / 2);
    if (edit.spans[mid]!.entry.end < second) lo = mid + 1;
    else hi = mid;
  }
  for (
    let i: number = Math.max(0, lo - 1);
    i < Math.min(edit.spans.length, lo + 2);
    ++i
  ) {
    const span: IEdit["spans"][number] = edit.spans[i]!;
    if (second === span.entry.end) return span.end;
    if (second === span.entry.activeEnd) return span.activeEnd;
    if (second === span.entry.activeStart) return span.activeStart;
  }
  const t: IRatio = exactSeconds(second);
  const index: number | null = frameIndex(t, edit.display.rate, "nearest");
  if (index !== null) {
    const frame: IRatio = frameTime(index, edit.display.rate);
    if (displayTime(frame) === second ||
      index / (edit.display.rate.numerator /
        edit.display.rate.denominator) === second)
      return edit.boundaries.get(index) ?? frame;
  }
  return edit.layerBoundaries?.get(second) ?? t;
}
