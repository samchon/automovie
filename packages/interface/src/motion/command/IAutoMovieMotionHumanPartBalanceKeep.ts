import type { IAutoMovieMotionHumanBalance } from "../human/balance/IAutoMovieMotionHumanBalance";

/** Keep the centre of mass over the support. */
export interface IAutoMovieMotionHumanPartBalanceKeep<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "balanceKeep";

  /** The part that shifts and the window on the enclosing clock. */
  readonly props: IAutoMovieMotionHumanBalance.IKeep<Instant>;
}
