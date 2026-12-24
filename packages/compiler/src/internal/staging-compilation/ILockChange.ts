/** A second at which the condition of a lock begins or ceases to hold. */
export interface ILockChange {
  /** The lock, by `addressKey`. */
  readonly lock: string;

  /** The second. */
  readonly second: number;

  /** Whether the lock holds from there on. */
  readonly holds: boolean;

  /**
   * Whether it is the last change. A lock that lets go of what makes its own condition true would
   * change without end, so it holds from there on.
   */
  readonly stays: boolean;
}
