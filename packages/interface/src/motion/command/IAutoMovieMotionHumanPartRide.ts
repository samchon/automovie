import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Ride a moving support with the requested contact posture. */
export interface IAutoMovieMotionHumanPartRide<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "ride";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IRide<Instant>, "phases">;
}
