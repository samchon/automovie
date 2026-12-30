import type { IRootSection } from "./IRootSection";

/** Whether the same thing gives the same root its place over the same time. */
export function isSameSection(a: IRootSection, b: IRootSection): boolean {
  return (
    a.body === b.body &&
    a.holder === b.holder &&
    a.by === b.by &&
    a.in === b.in &&
    a.flight === b.flight &&
    a.interval.start === b.interval.start &&
    a.interval.end === b.interval.end
  );
}
