/**
 * The knee, upper arm and elbow angles fitted to this body's floor rest.
 */
export interface IKnockdownFloorFit {
  /**
   * Seated knee flexion, degrees.
   */
  knee: number;
  /**
   * Lying upper-arm flexion, degrees.
   */
  arm: number;
  /**
   * Lying elbow flexion, degrees.
   */
  elbow: number;
}
