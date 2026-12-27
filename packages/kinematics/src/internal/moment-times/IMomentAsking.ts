/** What a plan asks for, whatever its durations want. */
export interface IMomentAsking {
  /** Whether each moment does not come in the plan. */
  readonly never: readonly boolean[];

  /** Whether each duration asks for something as long as both of its moments come. */
  readonly asks: readonly boolean[];
}
