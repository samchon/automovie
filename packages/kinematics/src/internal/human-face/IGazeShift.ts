/** One shift of a performer's gaze from a resting point to the next. */
export interface IGazeShift {
  /** The film second the eyes leave. */
  readonly onset: number;

  /** How far the eyes and the head together turn the line of sight. */
  readonly degrees: number;
}
