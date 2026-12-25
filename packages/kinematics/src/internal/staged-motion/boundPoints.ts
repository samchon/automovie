/** The least and the greatest x, y and z of some points. */
export function boundPoints(
  points: ArrayLike<number>,
): { readonly least: Float64Array; readonly most: Float64Array } {
  const least: Float64Array = new Float64Array(3).fill(Infinity);
  const most: Float64Array = new Float64Array(3).fill(-Infinity);
  for (let at: number = 0; at < points.length; ++at) {
    least[at % 3] = Math.min(least[at % 3]!, points[at]!);
    most[at % 3] = Math.max(most[at % 3]!, points[at]!);
  }
  return { least, most };
}
