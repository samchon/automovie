import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/** How long an operation takes for the entered body, before it has a clock. */
export interface IHumanOperationTiming {
  /** The whole operation's seconds. */
  seconds: number;

  /** The instants it publishes, in seconds from its start. */
  events: readonly IAutoMovieMotionEvent[];

  /** The variation reads the seconds were drawn from. */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}
