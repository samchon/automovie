/** One closing and reopening of both lids, by its four film seconds. */
export interface IBlink {
  /** The lids start to fall. */
  readonly start: number;

  /** They are closed. */
  readonly closed: number;

  /** They start to rise. */
  readonly opening: number;

  /** They are where they were. */
  readonly end: number;
}
