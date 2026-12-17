import type { IAutoMovieMotionHumanBalance } from "../human/balance/IAutoMovieMotionHumanBalance";

/** Balance against the weight of a load or a force at its handle. */
export interface IAutoMovieMotionHumanPartBalanceLeanInto<
  Instant extends string = string,
> {
  /** Fit the compensating lean. */
  readonly type: "balanceLeanInto";

  /** Applied load and interval on the action clock. */
  readonly props: Omit<IAutoMovieMotionHumanBalance.ILeanInto<Instant>, "phases">;
}
