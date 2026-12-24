/** Two angles about two axes. */
export interface IClipAxisPair {
  /** Radians about the first axis. */
  readonly first: number;

  /** Radians about the second one, which the first carries. */
  readonly second: number;

  /** Whether the attitude left the second one open, so that it kept its value. */
  readonly open: boolean;
}
