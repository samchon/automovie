/**
 * One complete body-reference vector in metres, without an unknown mass.
 */
export interface ICamelCohortsMeasures {
  /**
   * Ground to withers, excluding the hump, metres.
   */
  withers: number;
  /**
   * Chest circumference excluding the hump, metres.
   */
  girth: number;
  /**
   * Shoulder point to ischial point, metres.
   */
  body: number;
  /**
   * Larynx to neck attachment at the brisket, metres.
   */
  neck: number;
  /**
   * Mid-neck circumference, metres.
   */
  neckGirth: number;
  /**
   * Occipital crest to nose tip, metres.
   */
  head: number;
  /**
   * Tape path between ears via the occipital crest, used as a coarse
   * diameter.
   */
  headBreadth: number;
}
