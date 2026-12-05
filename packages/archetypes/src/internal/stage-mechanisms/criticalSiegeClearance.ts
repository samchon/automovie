/**
 * Include the exact periodic stationary angle without enumerating whole turns.
 */
export function criticalSiegeClearance(
  angles: Set<number>,
  cosine: number,
  sine: number,
  first: number,
  last: number,
): void {
  const base: number = (Math.atan2(sine, cosine) * 180) / Math.PI + 180;
  const angle: number = base + 360 * Math.ceil((first - base) / 360);
  if (angle >= first && angle <= last) angles.add(angle);
}
