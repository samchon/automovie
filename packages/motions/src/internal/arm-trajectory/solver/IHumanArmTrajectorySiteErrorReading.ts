/**
 * An error function's reading at the iterate: its values and Jacobian.
 */
export interface IHumanArmTrajectorySiteErrorReading {
  /**
   * The slide past the region's disc, millimetres: the constraint's value, at
   * most 0 when met.
   */
  excess: number;

  /**
   * The contact's offsets along the site's free axes, millimetres.
   */
  offsets: number[];

  /**
   * The variables, as the convex model indexes them.
   */
  index: number[];

  /**
   * The excess's derivative in each variable.
   */
  excessRow: number[];

  /**
   * Each offset's derivative in each variable.
   */
  offsetRows: number[][];
}
