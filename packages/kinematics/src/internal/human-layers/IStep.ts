/** A change of a value from rest to rest, along a minimum-jerk profile. */
export interface IStep {
  readonly start: number;
  readonly end: number;

  /** How much the value has changed at the end. */
  readonly change: number;
}
