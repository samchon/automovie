/**
 * The standing rest's authored shape.
 */
export interface IEquineComfortRestShape {
  /**
   * Degrees behind vertical the resting hoof's terminal bar points down.
   */
  tip: number;

  /**
   * Metres it is set forward.
   */
  forward: number;

  /**
   * Degrees the hips tilt to the resting side.
   */
  tilt: number;

  /**
   * Metres it is lifted on its way.
   */
  arc: number;
}
