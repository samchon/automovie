/*
 * Windows clipped to a window of the same unit, those that nothing is left of
 * dropped.
 */
export function clipHumanSpans<Span extends { from: number; to: number }>(
  spans: readonly Span[],
  start: number,
  end: number,
): Span[] {
  return spans
    .filter((span: Span): boolean => span.from < end && span.to > start)
    .map(
      (span: Span): Span => ({
        ...span,
        from: Math.max(span.from, start),
        to: Math.min(span.to, end),
      }),
    );
}
