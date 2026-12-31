/** A pose of a motion and the value that is kept there. */
export interface IMotionKey<T> {
  /** The pose, or a fraction of the way to the next. */
  readonly pose: number;

  readonly value: T;

  /**
   * Whether the caller's bound proves that the straight line from the key before
   * stays within the tolerance at every instant up to this key.
   *
   * False where the solved values only suggest it, which is everywhere without
   * a bound. The first key ends no line and is certified.
   */
  readonly certified: boolean;
}
