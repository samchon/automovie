import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { prepareDenseSolver } from "../dense-linear-algebra/prepareDenseSolver";

/**
 * A body's mass block on `(dx, dtheta)`: `m E` and its world inertia, the
 * inverse of the substep's frozen inverse inertia.
 */
export function massProjectXpbdJointTree(
  body: AutoMovieCoreXpbdBody,
): number[][] {
  const m: number = body.mass();
  const inverse: number[][] = [
    body.frozen.slice(0, 3),
    body.frozen.slice(3, 6),
    body.frozen.slice(6, 9),
  ];
  const solveInverse: ((right: readonly number[]) => number[]) | null =
    prepareDenseSolver(inverse);
  const columns: number[][] =
    solveInverse === null
      ? [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ]
      : [
          solveInverse([1, 0, 0]),
          solveInverse([0, 1, 0]),
          solveInverse([0, 0, 1]),
        ];
  return [
    [m, 0, 0, 0, 0, 0],
    [0, m, 0, 0, 0, 0],
    [0, 0, m, 0, 0, 0],
    [0, 0, 0, columns[0]![0]!, columns[1]![0]!, columns[2]![0]!],
    [0, 0, 0, columns[0]![1]!, columns[1]![1]!, columns[2]![1]!],
    [0, 0, 0, columns[0]![2]!, columns[1]![2]!, columns[2]![2]!],
  ];
}
