/** One solution for the turning coordinates of a joint. */
export interface IClipAngles {
  /** Degrees, in the order of the joint. */
  readonly angles: readonly number[];

  /** Whether the attitude left this coordinate open, so that it kept its value. */
  readonly open: readonly boolean[];
}
