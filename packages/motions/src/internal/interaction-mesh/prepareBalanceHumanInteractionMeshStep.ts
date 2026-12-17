import type { IHumanInteractionMeshStepRow } from "./IHumanInteractionMeshStepRow";
import { humanInteractionMeshStepDot } from "./humanInteractionMeshStepDot";

/**
 * Weight a unit barrier to balance the starting deformation gradient.
 *
 * @param size The coordinate dimension.
 * @returns The reader, from sparse energy terms before multiplying their
 *   barrier rows and the first barrier term in those rows, of the scalar
 *   minimising the combined gradient norm.
 */
export function prepareBalanceHumanInteractionMeshStep(
  size: number,
): (rows: readonly IHumanInteractionMeshStepRow[], first: number) => number {
  return (
    rows: readonly IHumanInteractionMeshStepRow[],
    first: number,
  ): number => {
    const elastic: Float64Array = new Float64Array(size);
    const barrier: Float64Array = new Float64Array(size);
    for (let i: number = 0; i < rows.length; i++) {
      const row: IHumanInteractionMeshStepRow = rows[i]!;
      const to: Float64Array = i < first ? elastic : barrier;
      for (let j: number = 0; j < row.index.length; j++)
        to[row.index[j]!]! += row.slope * row.coef[j]!;
    }
    const squared: number = humanInteractionMeshStepDot(barrier, barrier);
    return squared === 0
      ? 0
      : -humanInteractionMeshStepDot(barrier, elastic) / squared;
  };
}
