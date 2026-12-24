/** How fast one number of a statement can change over an interval, in its own unit. */
export interface IRowBound {
  /** Greatest size of its first rate, per second. */
  readonly first: number;

  /** Greatest size of its second rate, or infinity where it has no bound. */
  readonly second: number;

  /**
   * Greatest size of the fourth rate of its difference from what is asked, or infinity where
   * it has no bound.
   */
  readonly fourth: number;

  /**
   * Greatest size of the first and of the second rate of what is asked, or `null` where that
   * is one cubic between both ends, which its values and rates there tell.
   */
  readonly asked: { readonly first: number; readonly second: number } | null;
}
