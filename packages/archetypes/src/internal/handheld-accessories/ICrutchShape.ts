/**
 * The crutch's drawn proportions, metres.
 */
export interface ICrutchShape {
  /**
   * The shaft's radius.
   */
  shaft: number;

  /**
   * The rubber tip's radius.
   */
  baseRadius: number;

  /**
   * The rubber tip's height.
   */
  baseHeight: number;

  /**
   * The cuff band's section.
   */
  cuffSection: number;

  /**
   * How far the cuff's top stands behind the grip.
   */
  topSetback: number;
}
