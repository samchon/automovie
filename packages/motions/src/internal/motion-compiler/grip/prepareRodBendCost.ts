import type { IHumanSequentialConvexCost } from "../coupled/IHumanSequentialConvexCost";
import type { IHumanSequentialConvexRow } from "../coupled/IHumanSequentialConvexRow";

/**
 * State the bending energy of a chain of rigid links as a cost of its hinges.
 *
 * A hinge turned by an angle holds the curvature binormal `2 tan(angle / 2)`
 * squared, over the mean length of the two links it joins:
 * `Compute_Rod_Bending_Energy` of Codim-IPC (Library/FEM/Shell/Rod/
 * ROD_BENDING.h, Apache-2.0). Newton `f895949fd4` (Apache-2.0) states the same
 * law in `_finite_curvature_binormal` (newton/_src/solvers/rod_kernels.py) and
 * the same length in `_set_joint_rod_stiffnesses_from_rigidities`
 * (newton/_src/sim/builder.py).
 *
 * @param places The chain's two ends and the hinges between them along its
 *   length, in order, metres.
 * @returns The cost of every hinge's angle in radians, in the rod's bending
 *   rigidity over its length.
 */
export function prepareRodBendCost(
  places: readonly number[],
): IHumanSequentialConvexCost.IError {
  const length: number = places.at(-1)! - places[0]!;
  return {
    type: "squared",
    g: (angles: readonly number[]): readonly number[] =>
      angles.map((angle: number): number => 2 * Math.tan(angle / 2)),
    weights: places
      .slice(2)
      .map((upper: number, i: number): number =>
        (2 * length) / (upper - places[i]!)),
    linearise: (
      angles: readonly number[],
    ): readonly IHumanSequentialConvexRow[] =>
      angles.map((angle: number, i: number): IHumanSequentialConvexRow => ({
        value: 2 * Math.tan(angle / 2),
        index: [i],
        slope: [1 / Math.cos(angle / 2) ** 2],
      })),
  };
}
