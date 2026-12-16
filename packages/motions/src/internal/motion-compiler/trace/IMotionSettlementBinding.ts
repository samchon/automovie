import type { IAutoMovieMotionError } from "@automovie/interface";

import type { IMotionAddress } from "../IMotionAddress";
import type { MotionTrace } from "./MotionTrace";

/** A request to explain one placed segment's settlement attempts. */
export interface IMotionSettlementBinding {
  readonly trace: MotionTrace;
  readonly address: IMotionAddress;
  /**
   * The template result being reconsidered.
   *
   * @minimum 0
   */
  readonly slot: number;
  readonly generation: number;
  /** Shared across all settlement readers made for this placement. */
  readonly nextSettlement?: () => number;
  /** Only explicit causal links recorded during schedule admission. */
  readonly causes?: ReadonlyMap<IAutoMovieMotionError.IDroppedAction, number>;
}
