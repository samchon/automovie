/**
 * One tangential row of a patch.
 */
export interface IXpbdSupportComplementarityTangent {
  /**
   * The row.
   */
  row: number;

  /**
   * The friction each unit of the patch's normal impulses takes from the row
   * per unit of slip along it; zero elsewhere.
   */
  weights: number[];

  /**
   * The friction bound the contact passes' normal impulse gives, newton seconds.
   */
  capacity: number;

  /**
   * The friction the contact passes already gave along the row, newton seconds.
   */
  prior: number;
}
