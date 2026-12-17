/*
 * Exact polynomial endpoint-flat weight and its two normalized transverse
 * derivatives.
 */
export function constructionKnownPortWeights(
  v: number,
): readonly [number, number, number] {
  return [
    v * v * v * (10 - 15 * v + 6 * v * v),
    30 * v * v * (1 - v) * (1 - v),
    60 * v * (1 - v) * (1 - 2 * v),
  ];
}
