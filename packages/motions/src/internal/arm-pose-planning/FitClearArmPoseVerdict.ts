import type { IFitClearArmPoseClear } from "./IFitClearArmPoseClear";
import type { IFitClearArmPoseRefused } from "./IFitClearArmPoseRefused";

/**
 * The planner's verdict on one posture's arm goals.
 */
export type FitClearArmPoseVerdict = IFitClearArmPoseClear | IFitClearArmPoseRefused;
