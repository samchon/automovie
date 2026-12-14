/**
 * Prepare shortest-arc interpolation in radians.
 *
 * A half-turn keeps its wrapped sign. The result is relative to `from`
 * and can lie outside [−π, π].
 */
export function prepareAngle(
  from: number,
  to: number,
): (ratio: number) => number {
  let delta: number = (to - from) % (2 * Math.PI);
  if (delta > Math.PI) delta -= 2 * Math.PI;
  if (delta < -Math.PI) delta += 2 * Math.PI;
  const turn: number = delta;
  return (ratio: number): number => from + turn * ratio;
}
