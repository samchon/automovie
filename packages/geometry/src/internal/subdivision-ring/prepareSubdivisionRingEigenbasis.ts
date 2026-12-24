import type { IAutoMovieSubdivisionRingEigenbasis } from "@automovie/interface";

import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";
import type { SubdivisionRingEigenbasisReader } from "./SubdivisionRingEigenbasisReader";
import type { SubdivisionRingPoints } from "./SubdivisionRingPoints";
import { prepareSubdivisionRingStep } from "./prepareSubdivisionRingStep";
import { settleEigenmask } from "./settleEigenmask";
import { subdivisionRingEigenbasisDot } from "./subdivisionRingEigenbasisDot";
import { zeroSum } from "./zeroSum";

/**
 * Prepare the limit position and the two tangents of a ring from left
 * eigenvectors of its subdivision matrix.
 *
 * The position is the mask for the eigenvalue one and follows from one linear
 * system. The tangents belong to the two largest eigenvalues below it, whose
 * ratio to the next nears one as a vertex gets more edges, and which can fall
 * together, as at the single face of a boundary's corner.
 */
export function prepareSubdivisionRingEigenbasis(
  sharpness: readonly number[],
  faces: number,
): SubdivisionRingEigenbasisReader {
  const edgeCoordinates: number = 3 * sharpness.length;
  const size: number = 1 + sharpness.length + faces;
  const matrix: number[][] = [];
  const step: (ring: SubdivisionRingPoints) => SubdivisionRingPoints =
    prepareSubdivisionRingStep(sharpness, faces);
  for (let j: number = 0; j < size; ++j) {
    const unit: number[] = new Array<number>(size * 3).fill(0);
    unit[j * 3] = 1;
    const refined: SubdivisionRingPoints = step({
      centre: unit.slice(0, 3),
      edges: unit.slice(3, 3 + edgeCoordinates),
      diagonals: unit.slice(3 + edgeCoordinates),
    });
    const column: number[] = [
      ...refined.centre,
      ...refined.edges,
      ...refined.diagonals,
    ];
    for (let i: number = 0; i < size; ++i)
      (matrix[i] ??= [])[j] = column[i * 3]!;
  }
  // The limit mask keeps itself through a step and sums to one. Its equations
  // sum to zero, so the sum takes the place of any of them.
  const limit: number[] | null = solveDenseSystem(
    matrix.map((_: number[], j: number): number[] =>
      matrix.map((row: number[], i: number): number =>
        j === 0 ? 1 : row[j]! - (i === j ? 1 : 0),
      ),
    ),
    matrix.map((_: number[], j: number): number => (j === 0 ? 1 : 0)),
  );
  if (limit === null)
    throw new Error("a subdivision ring needs one limit position");

  const level: number[][] = matrix.map(zeroSum);
  const first: number[] = settleEigenmask(difference(1), level);
  const second: number[] = settleEigenmask(
    difference(size - 1),
    level.map((row: number[]): number[] => {
      const along: number = subdivisionRingEigenbasisDot(row, first);
      return row.map((x: number, i: number): number => x - along * first[i]!);
    }),
  );
  /** The mask that reads one point of the ring from its centre. */
  function difference(at: number): number[] {
    const mask: number[] = new Array<number>(size).fill(0);
    mask[0] = -1;
    mask[at] = 1;
    return mask;
  }
  return (
    ring: SubdivisionRingPoints,
  ): IAutoMovieSubdivisionRingEigenbasis.IResult => {
    const points: number[] = [...ring.centre, ...ring.edges, ...ring.diagonals];
    function apply(weights: readonly number[]): number[] {
      return [0, 1, 2].map((axis: number): number =>
        weights.reduce(
          (sum: number, weight: number, i: number): number =>
            sum + weight * points[i * 3 + axis]!,
          0,
        ),
      );
    }
    return { limit: apply(limit), tangents: [apply(first), apply(second)] };
  };
}
