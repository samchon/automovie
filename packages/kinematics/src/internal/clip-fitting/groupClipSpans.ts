import type { IClipSpan } from "./IClipSpan";
import type { IClipTouch } from "./IClipTouch";

/**
 * Spans whose sites share one link and one support and that overlap or touch each other,
 * also through a third one.
 *
 * @returns The numbers of the spans of each group. Every span is in exactly one.
 */
export function groupClipSpans(
  touches: readonly IClipTouch[],
  spans: readonly IClipSpan[],
): readonly (readonly number[])[] {
  const onSupport: Map<string, number[]> = new Map();
  const ofTouch: (number[] | undefined)[] = [];
  spans.forEach(({ contact }, index) => {
    let list = ofTouch[contact];
    if (!list) {
      const { link, entry } = touches[contact]!;
      const key = JSON.stringify([
        link,
        entry.a,
        entry.stands,
        entry.support,
        entry.scale ?? null,
      ]);
      list = onSupport.get(key) ?? [];
      onSupport.set(key, list);
      ofTouch[contact] = list;
    }
    list.push(index);
  });

  // A gap separates groups even if the declarations were out of order.
  const groups: number[][] = [];
  for (const list of onSupport.values()) {
    list.sort((a, b) => spans[a]!.during.start - spans[b]!.during.start);
    let last = -Infinity;
    let discontinuous: boolean = false;
    let group: number[] = [];
    for (const index of list) {
      const { start, end } = spans[index]!.during;
      if (start > last || (start === last && discontinuous)) {
        group = [];
        groups.push(group);
      }
      group.push(index);
      if (end > last) discontinuous = spans[index]!.cutAfter === true;
      else if (end === last && spans[index]!.cutAfter) discontinuous = true;
      last = Math.max(last, end);
    }
  }

  // The first site supplies the plane's direction. Keep the original order of
  // discovery within it, including ties, for every sum over the samples.
  for (const group of groups) {
    if (group.length < 2) continue;
    group.sort((a, b) => a - b);
    const open = new Set(group);
    open.delete(group[0]!);
    group.length = 1;
    for (const one of group) {
      if (!open.size) break;
      const a = spans[one]!.during;
      for (const other of open) {
        const b = spans[other]!.during;
        if (a.start > b.end || b.start > a.end) continue;
        group.push(other);
        open.delete(other);
      }
    }
  }
  return groups.sort((a, b) => a[0]! - b[0]!);
}
