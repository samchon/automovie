/**
 * Selected source dimensions; optional bare mass stays separate from
 * equipment.
 */
export interface ICreateCohortQuadrupedReference {
  /**
   * Reference withers height, metres.
   */
  withers: number;
  /**
   * Reference chest circumference, metres.
   */
  girth: number;
  /**
   * Measured bare kilograms, absent when the source supplies none.
   */
  mass?: number;
}
