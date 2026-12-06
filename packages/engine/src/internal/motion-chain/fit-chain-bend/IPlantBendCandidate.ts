import type { IPlantFittedCandidate } from "./IPlantFittedCandidate";

/**
 * Bend-plane parameter beside the contact/continuity scores it produced.
 */
export interface IPlantBendCandidate extends IPlantFittedCandidate {
  /**
   * Bend-plane angle around the current reach axis, radians.
   */
  angle: number;
}
