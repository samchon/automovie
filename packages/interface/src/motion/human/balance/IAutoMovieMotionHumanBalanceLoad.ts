import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A force leaned into: a partner's load borne through a frame (a climber on a
 * steadied ladder), leaned into about the ankles.
 */
export interface IAutoMovieMotionHumanBalanceLoad {
  /** The variant's tag. */
  type: "load";

  /** The partner whose weight loads the frame. */
  subject: string;

  /** The frame the load comes through. */
  through: IAutoMovieMotionFrameTarget;
}
