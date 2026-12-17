import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import { physicalRecoverySwing } from "../physical-recovery-steps/physicalRecoverySwing";

export function preparePhysicalBalanceSteps(
  limbs: readonly AutoMovieCorePhysicalBalanceTypes.ILimb[],
): (
  state: Readonly<IAutoMoviePhysicalRecoveryState>,
) => AutoMovieCorePhysicalBalance.ILimbStep[] {
  const places: Record<string, number | undefined> = Object.create(null);
  limbs.forEach(({ bone }, index): void => {
    places[bone] ??= index;
  });
  return (
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
  ): AutoMovieCorePhysicalBalance.ILimbStep[] =>
    physicalRecoverySwing(state).map(
      (
        step: IAutoMovieStepPlanner.IStep,
      ): AutoMovieCorePhysicalBalance.ILimbStep => ({
        limb: places[step.bone] ?? -1,
        step,
      }),
    );
}
