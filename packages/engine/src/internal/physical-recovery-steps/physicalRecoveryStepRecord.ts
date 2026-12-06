import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";

export function physicalRecoveryStepRecord(
  steps: IAutoMoviePhysicalRecoveryState["steps"],
  bone: string,
): number {
  /*
   * Where a limb's step under way is recorded: its latest unresolved record.
   * @param steps The recovery's recorded steps, in time order.
   * @param bone The limb's endpoint bone.
   * @returns The record's index, or -1 when the limb has none.
   */
  for (let index: number = steps.length - 1; index >= 0; index--)
    if (steps[index]!.bone === bone && !steps[index]!.resolved) return index;
  return -1;
}
