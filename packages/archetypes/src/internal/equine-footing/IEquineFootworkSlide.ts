/**
 * An admitted slide interval with its terminal stop already fixed by the
 * route.
 */
export interface IEquineFootworkSlide {
  /**
   * Slide entry begins at this film second, on the original route.
   */
  from: number;
  /**
   * Both hind feet reach their authored slide targets at this film second.
   */
  contact: number;
  /**
   * Model-space offset of the two hind footprints, metres.
   */
  advance: number;
}
