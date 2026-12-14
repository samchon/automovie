import type { IIntegral } from "./IIntegral";
import type { IPreparedVehicleBeltRolls } from "./IPreparedVehicleBeltRolls";
import type { IPreparedVehicleRollDistance } from "./IPreparedVehicleRollDistance";
import type { IPreparedVehicleRollGrid } from "./IPreparedVehicleRollGrid";
import type { IVehicleRollGridInput } from "./IVehicleRollGridInput";
import { excess } from "./excess";
import { prepareDistance } from "./prepareDistance";
import { prepareIntegral } from "./prepareIntegral";
import { prepareIntegrals } from "./prepareIntegrals";
import { prepareStraightDistance } from "./prepareStraightDistance";
import type { IBeltFactors } from "./prepareVehicleBeltRolls-operations/IBeltFactors";

/** Prepare both belt displacements and their independent covered clocks. */
export function prepareVehicleBeltRolls(
  grid: IPreparedVehicleRollGrid,
  factors: (state: IVehicleRollGridInput) => IBeltFactors,
): IPreparedVehicleBeltRolls {
  if (grid.straight) {
    const clock: IPreparedVehicleRollDistance = prepareStraightDistance(grid);
    return {
      covered: [clock, clock],
      rollAtSample: ({ progress }) => [progress, progress],
    };
  }
  const leftRoll: IIntegral = prepareIntegral();
  const leftCovered: IIntegral = prepareIntegral();
  const rightRoll: IIntegral = prepareIntegral();
  const rightCovered: IIntegral = prepareIntegral();
  prepareIntegrals(
    grid,
    [leftRoll, leftCovered, rightRoll, rightCovered],
    (state, weight) => {
      const { left, right }: IBeltFactors = factors(state);
      leftRoll.last += weight * excess(state, left, true);
      leftCovered.last += weight * excess(state, Math.abs(left), false);
      rightRoll.last += weight * excess(state, right, true);
      rightCovered.last += weight * excess(state, Math.abs(right), false);
    },
  );
  return {
    covered: [
      distance("left", leftCovered),
      distance("right", rightCovered),
    ],
    rollAtSample: ({ piece, progress, terminal, nodes, half }): readonly [
      number,
      number,
    ] => {
      const leftBefore: number = progress + leftRoll.prefixes[piece]!;
      const rightBefore: number = progress + rightRoll.prefixes[piece]!;
      if (terminal)
        return [leftBefore + leftRoll.last, rightBefore + rightRoll.last];

      // SciPy's vector quadrature evaluates all components at the same node
      // (_quad_vec.py, e29dcb65). Keep each belt's original summation order.
      let leftRemaining: number = 0;
      let rightRemaining: number = 0;
      for (const { state, weight } of nodes) {
        const { left, right }: IBeltFactors = factors(state);
        leftRemaining += weight * excess(state, left, true);
        rightRemaining += weight * excess(state, right, true);
      }
      return [
        leftBefore + leftRemaining * half,
        rightBefore + rightRemaining * half,
      ];
    },
  };

  function distance(
    side: keyof IBeltFactors,
    covered: IIntegral,
  ): IPreparedVehicleRollDistance {
    return prepareDistance(
      grid,
      (state: IVehicleRollGridInput): number => Math.abs(factors(state)[side]),
      covered,
    );
  }
}
