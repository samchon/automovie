/**
 * The angles a pose is made from.
 */
export interface IShape {
  /**
   * Each thigh's flexion, abduction and twist.
   */
  leg: readonly [number, number, number];

  /**
   * Each knee's flexion.
   */
  knee: number;

  /**
   * Each upper arm's flexion, abduction and twist.
   */
  arm: readonly [number, number, number];

  /**
   * Each elbow's flexion.
   */
  elbow: number;

  /**
   * The neck's flexion; negative raises the head.
   */
  neck: number;
}
