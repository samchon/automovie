/** Split each landmark interval without increasing the previous angular pitch. */
export function humanLoftAperturePhases(
  samples: number,
  landmarks: readonly number[] = [],
  multiple: number = 1,
): number[] {
  const turn: number = 2 * Math.PI;
  const cuts = new Set<number>([0, turn]);
  for (const phase of landmarks) {
    if (!Number.isFinite(phase))
      throw new Error("Lid landmark phases must be finite");
    const remainder: number = phase % turn;
    cuts.add(remainder < 0 ? remainder + turn : remainder);
  }
  const ordered = [...cuts].sort((a, b) => a - b);
  const spans = ordered.slice(1).map((end: number, i: number) => {
    const start: number = ordered[i]!;
    const span: number = end - start;
    return { start, span, count: Math.ceil(span * samples / turn) };
  });
  // Each trim interval owns equally many mesh edges. Fill any extra
  // columns in the largest remaining angular gaps without moving a cut.
  const count: number = spans.reduce((total, arc) => total + arc.count, 0);
  const target: number = Math.ceil(count / multiple) * multiple;
  for (let i: number = count; i < target; i++) {
    const longest = spans.reduce((a, b) =>
      a.span / a.count >= b.span / b.count ? a : b,
    );
    longest.count++;
  }
  return spans.flatMap(({ start, span, count }) =>
    Array.from({ length: count }, (_, k): number => start + (span * k) / count),
  );
}
