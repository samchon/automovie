import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Walk or run a route with an optional intermediate stop. */
export interface IAutoMovieMotionHumanPartTravel<
  Instant extends string = string,
> {
  /** Prepare the route between two action instants. */
  readonly type: "travel";

  /** Route, gait and instants on the shared clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ITravel<Instant>, "phases">;

  /**
   * Only for the base on a supported clock. On a shortened refusal, end
   * the preview at its last track and preserve contact times in seconds.
   * Omission keeps contact shares relative to the entire authored clock.
   */
  readonly retain?: "trackEnd";

  /** Prepend the findings of reached admissions in their original order. */
  readonly prior?: readonly { readonly warnings?: readonly IAutoMovieMotionError[] }[];
}
