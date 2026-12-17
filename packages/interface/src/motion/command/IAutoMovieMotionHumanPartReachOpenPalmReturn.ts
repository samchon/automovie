import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Retract an upright palm from its contact over the admitted interval. */
export interface IAutoMovieMotionHumanPartReachOpenPalmReturn<
  Instant extends string = string,
> {
  /** The reached open-palm action. */
  readonly type: "reachOpenPalmReturn";

  /** Live arguments on the composition clock. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IOpenPalmReturn<Instant>, "phases">;
}
