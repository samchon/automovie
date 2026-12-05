/**
 * One hand's held guard site in its shoulder's frame.
 */
export interface IGuardSite {
  /**
   * Toward the midline from the shoulder joint, in shoulder half widths.
   */
  inward: number;

  /**
   * Above the shoulder joint, in upper-arm lengths.
   */
  up: number;

  /**
   * Ahead of the shoulder joint, in whole-arm lengths.
   */
  forward: number;
}
