import type { IMeasureSpan } from "./IMeasureSpan";

/** Whether both ends of a span keep the bounds within the tolerance, or neither does. */
export function endsAgree(span: IMeasureSpan, tolerance: number): boolean {
  const { above, below } = span;
  const keeps = (end: "first" | "last"): boolean =>
    (above === null ||
      above[end] >= -tolerance) &&
      (below === null ||
      below[end] >= -tolerance);
  return keeps("first") === keeps("last");
}
