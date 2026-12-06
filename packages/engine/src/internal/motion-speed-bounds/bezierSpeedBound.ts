/**
 * An upper bound on the speed of a Bezier curve over `duration` seconds: its
 * degree times the longest control-polygon leg, over the duration, since the
 * derivative is a Bezier curve of those scaled legs and lies in their hull.
 */
export function bezierSpeedBound(
  points: readonly (readonly number[])[],
  duration: number,
): number {
  const degree: number = points.length - 1;
  let most: number = 0;
  for (let i: number = 0; i < degree; ++i) {
    const a: readonly number[] = points[i]!;
    const b: readonly number[] = points[i + 1]!;
    let square: number = 0;
    for (let d: number = 0; d < a.length; ++d) {
      const step: number = b[d]! - a[d]!;
      square += step * step;
    }
    most = Math.max(most, Math.sqrt(square));
  }
  return (degree * most) / duration;
}
