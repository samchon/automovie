/**
 * Joint angles of one symmetric floor posture, in clinical degrees.
 */
export interface IShape {
  /**
   * Hip flexion.
   */
  hip: number;
  /**
   * Knee flexion.
   */
  knee: number;
  /**
   * Shoulder flexion.
   */
  shoulder: number;
  /**
   * Elbow flexion.
   */
  elbow: number;
  /**
   * Neck flexion, defaulting to clinical zero.
   */
  neck?: number;
  /**
   * Ankle flexion, defaulting to clinical zero.
   */
  ankle?: number;
}
