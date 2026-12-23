import type { IGarmentBind } from "./IGarmentBind";

/**
 * Bind a point of cloth to one face of the neutral skin by the shares of the
 * nearest point on it.
 *
 * @param shares Barycentric shares that `closestPointOnTriangle` writes.
 */
export function bindGarmentPoint(
  positions: ArrayLike<number>,
  point: IGarmentBind.Vector,
  rows: readonly [number, number, number],
  shares: ArrayLike<number>,
): IGarmentBind {
  const way = (row: number): IGarmentBind.Vector =>
    [point[0] - positions[3 * row]!, point[1] - positions[3 * row + 1]!, point[2] - positions[3 * row + 2]!];
  return {
    rows, shares: [shares[0]!, shares[1]!, shares[2]!],
    ways: [way(rows[0]), way(rows[1]), way(rows[2])],
  };
}
