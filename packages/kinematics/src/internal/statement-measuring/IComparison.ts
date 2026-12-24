/** Several numbers of one pose with the change of each. */
export interface IComparison {
  /** The numbers. */
  readonly value: Float64Array;

  /** The change of each number with each unknown, and last per second while none moves. */
  readonly change: readonly Float64Array[];

  /** Whether that last change is known. */
  readonly drifts: boolean;
}
