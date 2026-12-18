/** One equally spaced line across an outline: where it enters and leaves. */
export interface IModelChord {
  /** Its constant coordinate. */
  readonly at: number;

  /** The lower end of the other coordinate. */
  readonly low: number;

  /** Its upper end. */
  readonly high: number;
}
