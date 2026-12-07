import { HUMAN_ARM_COORDINATE_RATES } from "../HUMAN_ARM_COORDINATE_RATES";
import type { IHumanArmTrajectoryKnotRates } from "../IHumanArmTrajectoryKnotRates";

import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../../human-arm-trajectory-model/prepareInner";

/**
 * The knots' rates nearest an iterate's within the coordinates' velocity
 * limits (`HUMAN_ARM_COORDINATE_RATES`), the moving knots' clamped and the
 * others kept, as the waypoints are projected into their ranges (`closest`),
 * so every trust box holds the step of no change.
 */
export function prepareLimited(
  c: IHumanArmTrajectoryModelContext,
): (rates: IHumanArmTrajectoryKnotRates) => IHumanArmTrajectoryKnotRates {
  const inner: ReturnType<typeof humanArmTrajectoryModelPrepareInner> =
    humanArmTrajectoryModelPrepareInner(c);
  return (
    rates: IHumanArmTrajectoryKnotRates,
  ): IHumanArmTrajectoryKnotRates => ({
    velocities: rates.velocities.map((arm: number[][]): number[][] =>
      arm.map((v: number[], k: number): number[] =>
        inner(k)
          ? v.map((value: number, d: number): number => {
              const rate: number = HUMAN_ARM_COORDINATE_RATES[d] ?? Infinity;
              return Math.min(rate, Math.max(-rate, value));
            })
          : [...v],
      ),
    ),
    accelerations: rates.accelerations.map((arm: number[][]): number[][] =>
      arm.map((v: number[]): number[] => [...v]),
    ),
  });
}
