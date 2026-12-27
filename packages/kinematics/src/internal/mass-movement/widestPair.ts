/** Diameter of a set of corners without retaining all pair distances. */
export function widestPair<T>(
  corners: readonly T[],
  distance: (a: T, b: T) => number,
): number {
  let wide = 0;
  for (let i = 1; i < corners.length; ++i)
    for (let j = 0; j < i; ++j)
      wide = Math.max(wide, distance(corners[i]!, corners[j]!));
  return wide;
}
