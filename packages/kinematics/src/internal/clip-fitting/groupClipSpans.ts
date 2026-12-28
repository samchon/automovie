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
  const intervals = spans.map(({ during: { start, end } }) => ({ start, end }));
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
    list.sort((a, b) => intervals[a]!.start - intervals[b]!.start);
    let last = -Infinity;
    let discontinuous: boolean = false;
    let group: number[] = [];
    for (const index of list) {
      const { start, end } = intervals[index]!;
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
    const byStart = group.slice();
    const byEnd = group.slice().sort((a, b) => intervals[b]!.end - intervals[a]!.end);
    const first = group.reduce((a, b) => Math.min(a, b));
    const origin = intervals[first]!;
    group.length = 0;
    group.push(first);
    // The visited intervals form one connected union. After the first
    // interval, all unseen neighbours lie beyond one of its two ends.
    let left = 0;
    let right = 0;
    while (left < byEnd.length && intervals[byEnd[left]!]!.end >= origin.start) ++left;
    for (const one of group) {
      const { start, end } = intervals[one]!;
      const next: number[] = [];
      while (right < byStart.length && intervals[byStart[right]!]!.start <= end) {
        const i = byStart[right++]!;
        if (i !== first && intervals[i]!.end >= origin.start) next.push(i);
      }
      while (left < byEnd.length && intervals[byEnd[left]!]!.end >= start)
        next.push(byEnd[left++]!);
      for (const i of next.sort((a, b) => a - b)) group.push(i);
    }
  }
  return groups.sort((a, b) => a[0]! - b[0]!);
}
