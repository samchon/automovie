/**
 * Fixed physical bounds supplied by the walking reach rule's owner.
 */
export interface IWalkReachSwingBounds {
  /**
   * Minimum knee flexion, degrees.
   */
  knee: number;

  /**
   * Maximum thigh extension, degrees.
   */
  extension: number;

  /**
   * Maximum ankle side lean, degrees.
   */
  side: number;

  /**
   * Maximum hip twist, degrees.
   */
  twist: number;

  /**
   * Swing share over which the ranges enter or leave.
   */
  fade: number;
}
