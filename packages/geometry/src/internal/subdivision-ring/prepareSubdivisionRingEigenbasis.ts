import type { IAutoMovieSubdivisionRingEigenbasis } from "@automovie/interface";

import { EIGEN_STEPS } from "./EIGEN_STEPS";
import type { SubdivisionRingEigenbasisReader } from "./SubdivisionRingEigenbasisReader";
import type { SubdivisionRingPoints } from "./SubdivisionRingPoints";
import { normalise } from "./normalise";
import { prepareSubdivisionRingStep } from "./prepareSubdivisionRingStep";
import { refineEigenmask } from "./refineEigenmask";
import { subdivisionRingEigenbasisDot } from "./subdivisionRingEigenbasisDot";
import { zeroSum } from "./zeroSum";

/**
 * Prepare the limit position and the two tangents of a ring from left
 * eigenvectors of its subdivision matrix.
 *
 * Repeated multiplication finds all three masks. Its error falls by the ratio of
 * two eigenvalues in each step, which nears one as a vertex gets more edges, and
 * only as one over the steps where two eigenvectors fall together, as at the
 * single face of a boundary's corner. A mask that still moves after the steps is
 * therefore refined to its eigenvector.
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
  function times(w: readonly number[]): number[] {
    const out: number[] = new Array<number>(size).fill(0);
    for (let i: number = 0; i < size; ++i)
      for (let j: number = 0; j < size; ++j) out[j]! += w[i]! * matrix[i]![j]!;
    return out;
  }

  let limit: number[] = new Array<number>(size).fill(0);
  limit[0] = 1;
  let first: number[] = new Array<number>(size).fill(0);
  let second: number[] = new Array<number>(size).fill(0);
  first[0] = -1;
  first[1] = 1;
  second[0] = -1;
  second[size - 1] = 1;
  // Near enough to an eigenvector that the refinement does not reach another one.
  const near: number = 1e-6;
  const rounding: number = 16 * size * Number.EPSILON;
  let moved: number[] = [Infinity, Infinity, Infinity];
  for (
    let step: number = 0;
    step < EIGEN_STEPS || Math.max(...moved) > near;
    ++step
  ) {
    const before: readonly (readonly number[])[] = [limit, first, second];
    limit = times(limit);
    first = normalise(zeroSum(times(first)));
    second = zeroSum(times(second));
    const along: number = subdivisionRingEigenbasisDot(second, first);
    second = normalise(
      second.map((x: number, i: number): number => x - along * first[i]!),
    );
    moved = [limit, first, second].map((mask: number[], k: number): number =>
      mask.reduce(
        (most: number, x: number, i: number): number =>
          Math.max(most, Math.abs(x - before[k]![i]!)),
        0,
      ),
    );
  }
  if (moved[0]! > rounding) {
    const mask: number[] = refineEigenmask(limit, matrix);
    const sum: number = mask.reduce((a: number, b: number): number => a + b, 0);
    limit = mask.map((x: number): number => x / sum);
  }
  if (moved[1]! > rounding || moved[2]! > rounding) {
    const level: number[][] = matrix.map(zeroSum);
    first = refineEigenmask(first, level);
    second = refineEigenmask(
      second,
      level.map((row: number[]): number[] => {
        const along: number = subdivisionRingEigenbasisDot(row, first);
        return row.map((x: number, i: number): number => x - along * first[i]!);
      }),
    );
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
