/**
 * A contact: the place of the body met among the input's bodies, and when.
 */
export interface IContactImpactHit {
  /** The met body's place among the input's bodies. */
  against: number;

  /** The impact time, seconds. */
  time: number;
}
