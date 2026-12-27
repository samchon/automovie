import { eliminateDenseRows } from "../dense-linear-algebra/eliminateDenseRows";
import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";
import type { ILooseShape } from "./ILooseShape";

/**
 * The weights of the corners of a cell whose mean at rest is nearest to a place, or `null`
 * for a cell without an extent. A weight below 0 says that the place lies outside.
 */
export function weighLooseCell(
  { rest }: ILooseShape,
  corners: readonly number[],
  place: readonly number[],
): readonly number[] | null {
  const at = (corner: number, axis: number): number => rest[3 * corners[corner]! +
    axis]!;
  const edges: readonly (readonly number[])[] = corners.slice(1).map(
    (_, edge) => [0, 1, 2].map((axis) => at(edge + 1, axis) - at(0, axis)),
  );
  const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! +
    a[1]! * b[1]! +
    a[2]! * b[2]!;
  // Edges of length 1 keep the system alike for cells of every size.
  const lengths: readonly number[] = edges.map((edge) =>
    Math.sqrt(dot(edge, edge)),
  );
  if (lengths.includes(0)) return null;
  const units: readonly (readonly number[])[] = edges.map((edge, index) =>
    edge.map((one) => one / lengths[index]!),
  );
  const gram: number[][] = units.map((row) =>
    units.map((column) => dot(row, column)),
  );
  // The affine coordinates of a corner are known exactly. Solving for
  // them with rounded unit edges can give its neighbours a share. The
  // same pivots must still admit the cell, even at its first corner.
  const corner: number = corners.findIndex((_, i) =>
    place[0] === at(i, 0) && place[1] === at(i, 1) && place[2] === at(i, 2));
  if (corner >= 0)
    return eliminateDenseRows(gram, gram.length)
      ? corners.map((_, i) => Number(i === corner))
      : null;
  const way: readonly number[] = place.map((one, axis) => one - at(0, axis));
  const shares: readonly number[] | null = solveDenseSystem(
    gram,
    units.map((unit) => dot(unit, way)),
  );
  if (!shares) return null;
  const weights: readonly number[] = shares.map(
    (share, index) => share / lengths[index]!,
  );
  return [1 - weights.reduce((sum, one) => sum + one, 0), ...weights];
}
