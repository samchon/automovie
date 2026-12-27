/** The greatest difference of a written channel from its source, and where it is. */
export interface ITrackWitness {
  /** In the unit of the measure of the channel. */
  readonly maximum: number;
  /** Clip second. */
  readonly second: number;
}
