/** The seconds of a push, on its action's clock. */
export interface IFlightTakeoffWindow {
  /** The push starts down into its crouch. */
  start: number;

  /** The knees are deepest; the declared share of the push when absent. */
  lowest?: number;

  /** The last foot leaves. */
  time: number;
}
