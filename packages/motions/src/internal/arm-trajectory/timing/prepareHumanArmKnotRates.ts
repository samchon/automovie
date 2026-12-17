import type {
  IHumanMinimumJerkSplineDerivatives,
} from "../../posture-curves/IHumanMinimumJerkSplineDerivatives";
import {
  prepareHumanMinimumJerkSplineDerivatives,
} from "../../posture-curves/prepareHumanMinimumJerkSplineDerivatives";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";

/**
 * Prepare the rates a trajectory of positions starts from.
 *
 * They are the minimum-jerk spline's through the positions
 * (`humanMinimumJerkSplineDerivatives`), at rest at its ends: the seed of the
 * knots' velocities and accelerations, which the optimiser then moves.
 *
 * @param knots The knots' seconds.
 * @returns The reader of their rates at each arm's coordinates at each knot.
 */
export function prepareHumanArmKnotRates(
  knots: readonly number[],
): (
  x: readonly (readonly (readonly number[])[])[],
) => IHumanArmTrajectoryKnotRates {
  const derivatives: ReturnType<typeof prepareHumanMinimumJerkSplineDerivatives> =
    prepareHumanMinimumJerkSplineDerivatives(knots);
  return (
    x: readonly (readonly (readonly number[])[])[],
  ): IHumanArmTrajectoryKnotRates => {
    const solved: (readonly IHumanMinimumJerkSplineDerivatives[])[] = x.map(
      (
        arm: readonly (readonly number[])[],
      ): readonly IHumanMinimumJerkSplineDerivatives[] =>
        derivatives(arm),
    );
    return {
      velocities: solved.map(
        (s: readonly IHumanMinimumJerkSplineDerivatives[]): number[][] =>
          s.map(
            ({ velocity }: IHumanMinimumJerkSplineDerivatives): number[] => [
              ...velocity,
            ],
          ),
      ),
      accelerations: solved.map(
        (s: readonly IHumanMinimumJerkSplineDerivatives[]): number[][] =>
          s.map(
            ({ acceleration }: IHumanMinimumJerkSplineDerivatives): number[] => [
              ...acceleration,
            ],
          ),
      ),
    };
  };
}
