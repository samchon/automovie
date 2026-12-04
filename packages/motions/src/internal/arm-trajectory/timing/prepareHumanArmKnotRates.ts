import type {
  IHumanMinimumJerkSplineDerivatives,
} from "../../posture-curves/IHumanMinimumJerkSplineDerivatives";
import {
  prepareHumanMinimumJerkSplineDerivatives,
} from "../../posture-curves/prepareHumanMinimumJerkSplineDerivatives";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";

/**
 * The rates a trajectory of positions starts from: the minimum-jerk spline's
 * through them (`humanMinimumJerkSplineDerivatives`), at rest at its ends,
 * the seed of the knots' own velocities and accelerations, which the
 * optimiser then moves.
 * Parameter knots: The knots' seconds.
 * Returns: The reader of their rates at each arm's coordinates at each knot.
 */
export function prepareHumanArmKnotRates(
  knots: readonly number[],
): (x: readonly (readonly (readonly number[])[])[]) => IHumanArmTrajectoryKnotRates {
  const derivatives = prepareHumanMinimumJerkSplineDerivatives(knots);
  return (x: readonly (readonly (readonly number[])[])[]): IHumanArmTrajectoryKnotRates => {
    const solved: (readonly IHumanMinimumJerkSplineDerivatives[])[] = x.map(
      (
        arm: readonly (readonly number[])[],
      ): readonly IHumanMinimumJerkSplineDerivatives[] =>
        derivatives(arm),
    );
    return {
      velocities: solved.map(
        (s: readonly IHumanMinimumJerkSplineDerivatives[]): number[][] =>
          s.map(({ velocity }): number[] => [...velocity]),
      ),
      accelerations: solved.map(
        (s: readonly IHumanMinimumJerkSplineDerivatives[]): number[][] =>
          s.map(({ acceleration }): number[] => [...acceleration]),
      ),
    };
  };
}
