import type { IAutoMovieMotionHumanBalance } from "../human/balance/IAutoMovieMotionHumanBalance";

/** Keep balance over the already fitted window. */
export interface IAutoMovieMotionHumanPartBalanceKeep {
  /** Operation requested by a reached input. */
  readonly type: "balanceKeep";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: IAutoMovieMotionHumanBalance.IKeepWindow;
}
