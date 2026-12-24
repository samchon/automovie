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
  const bearing = ({ entry }: IClipTouch): string => JSON.stringify([
    entry.a,
    entry.stands,
    entry.support,
    entry.scale ?? null,
  ]);
  const joins = (one: number, other: number): boolean => {
    const a: IClipSpan = spans[one]!;
    const b: IClipSpan = spans[other]!;
    return touches[a.contact]!.link === touches[b.contact]!.link &&
      a.during.start <= b.during.end && b.during.start <= a.during.end &&
      bearing(touches[a.contact]!) === bearing(touches[b.contact]!);
  };
  const open: Set<number> = new Set(spans.keys());
  const groups: (readonly number[])[] = [];
  for (const first of open) {
    const group: number[] = [first];
    open.delete(first);
    for (const one of group)
      for (const other of open)
        if (joins(one, other)) {
          group.push(other);
          open.delete(other);
        }
    groups.push(group);
  }
  return groups;
}
