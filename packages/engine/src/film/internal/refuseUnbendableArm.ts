import type {
  IAutoMovieArmChainFault,
  IAutoMovieEnginePerformShotGateContext,
} from "@automovie/interface";
import { IAutoMovieSkeleton } from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { describeInvalidValue } from "../../validation/internal/describeInvalidValue";

/*
 * Refuse an arm verb asked of a rig whose elbow cannot bend that arm.
 */
export function refuseUnbendableArm(
  context: IAutoMovieEnginePerformShotGateContext,
  side: "left" | "right",
  path: string,
  performers: readonly string[],
): void {
  for (const performer of performers) {
    const rig: IAutoMovieSkeleton | null = context.skeleton(performer);
    if (rig === null) continue;
    const fault: IAutoMovieArmChainFault | null =
      AutoMovieEngineKinematics.armChainFault(rig, side);
    if (fault === null) continue;
    context.out.push(
      "type",
      path,
      `"${describeInvalidValue(performer)}" cannot perform an arm verb on its ${side} arm: ${fault.reason}`,
      side,
    );
  }
}
