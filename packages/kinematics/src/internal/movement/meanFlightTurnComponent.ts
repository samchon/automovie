/** Integral mean of a sinusoid between two angles, including a straight leg. */
export function meanFlightTurnComponent(
  angle: number,
  change: number,
  cosine: boolean,
): number {
  const half = change / 2;
  return (
    (cosine ? Math.cos(angle + half) : Math.sin(angle + half)) *
    (half === 0 ? 1 : Math.sin(half) / half)
  );
}
