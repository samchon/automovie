import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { vectorOverflows } from "../motion-validation/vectorOverflows";
import { ZERO } from "../vectors/vector3/ZERO";
import { BASIS } from "./BASIS";
import { COST } from "./COST";
import type { ISpan } from "./ISpan";
import { ORDERS } from "./ORDERS";

/**
 * Assemble and solve equation 13 for the free waypoint derivatives.
 *
 * Compare `solveLinear` and `computeQuadraticCostJacobian` in
 * ethz-asl/mav_trajectory_generation at 7aeebd9f819217502fd1c5489da49efadf90d411,
 * mav_trajectory_generation/include/mav_trajectory_generation/impl/polynomial_optimization_linear_impl.h.
 */
export function fit(
  spans: readonly ISpan[],
  fixed: readonly (IAutoMovieVector3 | undefined)[],
): IAutoMovieVector3[] | null {
  let size: number = 0;
  const columns: number[] = fixed.map(
    (value: IAutoMovieVector3 | undefined): number =>
      value === undefined ? size++ : -1,
  );
  const matrix: number[][] = Array.from({ length: size }, (): number[] =>
    new Array<number>(size).fill(0),
  );
  const right: IAutoMovieVector3[] = Array.from(
    { length: size },
    (): IAutoMovieVector3 => ({ ...ZERO }),
  );
  for (const [spanIndex, span] of spans.entries()) {
    const offset: number = spanIndex * 4 + 1;
    // Integrating squared snap on a span contributes duration ** -7.
    // A common multiplier of shortest ** 7 leaves the minimum unchanged.
    for (let i: number = 0; i < BASIS.length; ++i) {
      const row: number = columns[offset + i]!;
      if (row < 0) continue;
      const scale: number = span.weight * span.scales[ORDERS[i]!]!;
      for (let j: number = 0; j < BASIS.length; ++j) {
        const order: number = ORDERS[j]!;
        const entry: number = COST[i]![j]! * scale * span.scales[order]!;
        const column: number = columns[offset + j]!;
        if (column >= 0) matrix[row]![column]! += entry;
        else {
          const value: IAutoMovieVector3 =
            order === 0 ? span.displacement : fixed[offset + j]!;
          right[row]!.x -= entry * value.x;
          right[row]!.y -= entry * value.y;
          right[row]!.z -= entry * value.z;
        }
      }
    }
  }

  // A zero-cost variation is one cubic across the trajectory. Its end
  // positions and velocities vanish, so it is zero. Equilibrate the positive
  // definite free block before applying the shared relative pivot bound.
  // A pivot can lose definiteness to rounding or overflow.
  if (
    matrix.some((row: number[], i: number): boolean => {
      const pivot: number = row[i]!;
      return pivot <= 0 || pivot === Infinity;
    })
  )
    return null;
  const diagonal: number[] = matrix.map((row: number[], i: number): number =>
    Math.sqrt(row[i]!),
  );
  for (let i: number = 0; i < size; ++i)
    for (let j: number = 0; j < size; ++j)
      matrix[i]![j] = matrix[i]![j]! / diagonal[i]! / diagonal[j]!;
  const solve: ((right: readonly number[]) => number[]) | null =
    AutoMovieCoreMath.prepareLinearSystem(matrix);
  if (solve === null) return null;
  const x: number[] = solve(
    right.map(
      (value: IAutoMovieVector3, i: number): number => value.x / diagonal[i]!,
    ),
  );
  const y: number[] = solve(
    right.map(
      (value: IAutoMovieVector3, i: number): number => value.y / diagonal[i]!,
    ),
  );
  const z: number[] = solve(
    right.map(
      (value: IAutoMovieVector3, i: number): number => value.z / diagonal[i]!,
    ),
  );
  const derivatives: IAutoMovieVector3[] = fixed.map(
    (
      value: IAutoMovieVector3 | undefined,
      index: number,
    ): IAutoMovieVector3 => {
      if (value !== undefined) return value;
      const column: number = columns[index]!;
      const scale: number = diagonal[column]!;
      return {
        x: x[column]! / scale,
        y: y[column]! / scale,
        z: z[column]! / scale,
      };
    },
  );
  return derivatives.some(vectorOverflows) ? null : derivatives;
}
