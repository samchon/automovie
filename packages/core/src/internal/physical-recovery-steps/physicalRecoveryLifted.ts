import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import { physicalRecoverySwing } from "./physicalRecoverySwing";

export function physicalRecoveryLifted(
  state: IAutoMoviePhysicalRecoveryState | undefined,
): string[] {
  /*
   * The limbs a recovery swing has lifted: under way and no longer seated, which
   * the stance and support tracking no longer carry.
   * @param state The recovery's state, if any.
   * @returns Their endpoint bones, the swing's first.
   */
  return physicalRecoverySwing(state)
    .map((step: IAutoMovieStepPlanner.IStep): string => step.bone)
    .filter((bone: string): boolean => !state?.seating?.[bone]);
}
