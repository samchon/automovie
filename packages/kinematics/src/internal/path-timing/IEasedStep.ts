/** A step from 0 to 1 with one rise and one fall of the speed. */
export interface IEasedStep {
  /** Shares at which the third derivative changes. */
  readonly bends: readonly [first: number, second: number];

  /** The third derivative up to the first bend, between both, and behind the second. */
  readonly thirds: readonly [first: number, second: number, third: number];
}
