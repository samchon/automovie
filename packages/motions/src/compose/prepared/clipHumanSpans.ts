/*
 * Windows clipped to a window of the same unit, those that nothing is left of
 * dropped.
 */
export function clipHumanSpans<Span extends { from: number; to: number }>(
  spans: readonly Span[],
  from: number,
  to: number,
): Span[] {
  return spans
    .filter((span: Span): boolean => span.from < to && span.to > from)
    .map(
      (span: Span): Span => ({
        ...span,
        from: Math.max(span.from, from),
        to: Math.min(span.to, to),
      }),
    );
}
