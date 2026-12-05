/**
 * What the schedule reads of the performer's parameters.
 */
export interface IParams {
  /**
   * The performer's part in the figure.
   */
  role?: string;

  /**
   * The flyer's left and right bases.
   */
  bases?: readonly [string, string];

  /**
   * The performer's delay in 0.35 s steps.
   */
  ratio?: number;
}
