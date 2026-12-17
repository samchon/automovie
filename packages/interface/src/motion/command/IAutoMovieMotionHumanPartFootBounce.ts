import type { IAutoMovieMotionHumanFoot } from "../human/foot/IAutoMovieMotionHumanFoot";

/** Bounce the heel about the supported forefoot on a measured or counted rhythm. */
export interface IAutoMovieMotionHumanPartFootBounce<
  Instant extends string = string,
> {
  /** The reached foot action. */
  readonly type: "footBounce";

  /** The paired rate and lift or count and angle, on the composition clock. */
  readonly props:
    | Omit<IAutoMovieMotionHumanFoot.IBounce<Instant>, "phases">
    | Omit<IAutoMovieMotionHumanFoot.IBounceByCount<Instant>, "phases">;
}
