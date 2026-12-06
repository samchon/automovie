import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import { physicalRecoverySwing } from "./physicalRecoverySwing";

export function preparePhysicalRecoveryLimbSwing(
  bone: string,
): (
  state: IAutoMoviePhysicalRecoveryState | undefined,
) => IAutoMovieStepPlanner.IStep | undefined {
  /*
   * The step under way for a limb, if any.
   * @param state The recovery's state, if any.
   * @param bone The limb's endpoint bone.
   * @returns Its step, or undefined.
   */
  return (
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ): IAutoMovieStepPlanner.IStep | undefined =>
    physicalRecoverySwing(state).find(
      (step: IAutoMovieStepPlanner.IStep): boolean => step.bone === bone,
    );
}
