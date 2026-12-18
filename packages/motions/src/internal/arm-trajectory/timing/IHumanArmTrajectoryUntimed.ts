import type { IHumanPathParameterizationResult } from "../../motion-compiler/timing/IHumanPathParameterizationResult";

export interface IHumanArmTrajectoryUntimed {
  success: false;
  type: Exclude<IHumanPathParameterizationResult["status"], "ok"> | "untraversable";
}
