/**
 * Windows clipped to a window of the same unit, those that nothing is left of
 * dropped.
 */
export function clipHumanSpans<Span extends { start: number; end: number }>(
  spans: readonly Span[],
  start: number,
  end: number,
): Span[] {
  return spans
    .filter((span: Span): boolean => span.start < end && span.end > start)
    .map(
      (span: Span): Span => ({
        ...span,
        start: Math.max(span.start, start),
        end: Math.min(span.end, end),
      }),
    );
}
