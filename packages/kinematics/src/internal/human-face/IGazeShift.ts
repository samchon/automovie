/** One shift of a performer's gaze from a resting point to the next. */
export interface IGazeShift {
  /** The film second the eyes leave. */
  readonly onset: number;

  /** How long the eyes travel. */
  readonly seconds: number;

  /** How far the line of sight turns. */
  readonly degrees: number;
}
