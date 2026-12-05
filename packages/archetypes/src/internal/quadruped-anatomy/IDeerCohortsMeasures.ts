/**
 * Whole external body means in metres and kilograms.
 */
export interface IDeerCohortsMeasures {
  /**
   * Ground to shoulder landmark, metres.
   */
  withers: number;
  /**
   * Chest circumference, metres.
   */
  girth: number;
  /**
   * Shoulder-to-rump straight length, metres.
   */
  body: number;
  /**
   * Published bare body mean, kilograms; excludes authored equipment.
   */
  mass: number;
}
