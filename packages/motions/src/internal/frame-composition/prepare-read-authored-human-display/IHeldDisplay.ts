/** A held second's sample, retained for the action that shows it. */
export interface IHeldDisplay<Sample> {
  /** The held second. */
  readonly time: number;

  /** Its sample. */
  readonly sample: Sample;
}
