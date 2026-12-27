/**
 * State how the weight of each shape of one turn runs over its angle.
 *
 * A shape rises from the angle of the one before it, or from rest, to its own and falls to that of the next one. The last one
 * stays. The points of a falling turn are given from its end, because the source of a curve rises.
 *
 * @param start Angle at rest, degrees.
 * @param values Angles of the shapes, from the nearest to rest on.
 */
export function rampSkinSamples(
  start: number,
  values: readonly number[],
): { source: number; output: number }[][] {
  return values.map((value, i) => {
    const points: { source: number; output: number }[] = [
      { source: values[i - 1] ?? start, output: 0 },
      { source: value, output: 1 },
      ...values.slice(i + 1, i + 2).map((next) => ({ source: next, output: 0 })),
    ];
    return value < start ? points.reverse() : points;
  });
}
