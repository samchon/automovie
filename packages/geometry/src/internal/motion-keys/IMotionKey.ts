/** A pose of a motion and the value that is kept there. */
export interface IMotionKey<T> {
  /** The pose, or a fraction of the way to the next. */
  readonly pose: number;

  readonly value: T;
}
