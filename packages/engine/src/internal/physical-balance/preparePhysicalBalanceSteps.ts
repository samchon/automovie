import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import { physicalRecoverySwing } from "../physical-recovery-steps/physicalRecoverySwing";

export function preparePhysicalBalanceSteps(
  limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[],
): (state: Readonly<IAutoMoviePhysicalRecoveryState>) => AutoMovieEnginePhysicalBalance.ILimbStep[] {
  const places: Record<string, number | undefined> = Object.create(null);
  limbs.forEach(({ bone }, index): void => {
    places[bone] ??= index;
  });
  return (state: Readonly<IAutoMoviePhysicalRecoveryState>): AutoMovieEnginePhysicalBalance.ILimbStep[] =>
    physicalRecoverySwing(state).map(
      (step: IAutoMovieStepPlanner.IStep): AutoMovieEnginePhysicalBalance.ILimbStep => ({
        limb: places[step.bone] ?? -1,
        step,
      }),
    );
}
