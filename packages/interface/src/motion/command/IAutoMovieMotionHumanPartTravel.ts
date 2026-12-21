import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Walk or run a route with an optional intermediate stop. */
export interface IAutoMovieMotionHumanPartTravel<
  Instant extends string = string,
> {
  /** Prepare the route between two action instants. */
  readonly type: "travel";

  /** Route, gait and instants on the shared clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ITravel<Instant>, "phases" | "gap" | "pace"> & {
    /** Dimensionless speed or a reference speed (m/s) at a measured hip height (m). */
    readonly pace?: (
      | { readonly froude: number }
      | { readonly speed: number; readonly hipHeight: number }
    ) & {
      /** Fraction of a stride spent in stance, below half for flight. Absent for walking. */
      readonly duty?: number;
    };
    readonly gap?: IAutoMovieMotionHumanBase.ITravelGap;
  };
}
