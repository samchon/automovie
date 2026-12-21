import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Walk or run a route with an optional intermediate stop. */
export interface IAutoMovieMotionHumanPartTravel<
  Instant extends string = string,
> {
  /** Prepare the route between two action instants. */
  readonly type: "travel";

  /** Route, gait and instants on the shared clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ITravel<Instant>, "phases" | "gap"> & {
    readonly gap?: IAutoMovieMotionHumanBase.ITravelGap;
  };
}
