/**
 * A point with one axis dropped.
 */
export function dropAxis(point: number[], drop: number): number[] {
  return [0, 1, 2]
    .filter((axis: number): boolean => axis !== drop)
    .map((axis: number): number => point[axis]!);
}
