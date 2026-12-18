import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

/** What timing an operation reads besides the entered body. */
export interface IHumanOperationScope {
  /**
   * The takeoff an operation is layered over, as the composition's `over`
   * states it. A flight over a takeoff leaves with the takeoff's release.
   */
  readonly takeoff: (
    operation: IAutoMovieMotionHumanOperand,
  ) => IAutoMovieMotionHumanFlight.ITakeoff<string> | undefined;

  /**
   * The action second an instant opens at, from the phases timed before the
   * one being timed; none for an instant not yet open.
   */
  readonly opened: (instant: string) => number | undefined;
}
