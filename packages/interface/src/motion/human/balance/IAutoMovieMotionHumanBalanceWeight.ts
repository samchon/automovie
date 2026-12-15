import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A force leaned into: a carried weight as a share of body mass hung at the
 * holding hands, leaned against about the hips (Winter's segment tables).
 */
export interface IAutoMovieMotionHumanBalanceWeight {
  /** The variant's tag. */
  type: "weight";

  /** The weight's share of body mass. */
  share: number;

  /** Where it hangs: the holding hands' frames. */
  at: readonly IAutoMovieMotionFrameTarget[];
}
