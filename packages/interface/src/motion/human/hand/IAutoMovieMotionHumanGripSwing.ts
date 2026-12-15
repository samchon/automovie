import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/** A mechanism swung right-handed about a hinge line (a door, a lid). */
export interface IAutoMovieMotionHumanGripSwing {
  /** The variant's tag. */
  type: "swing";

  /** The swing, degrees, right-handed about the hinge's +Y. */
  angle: number;

  /**
   * The hinge's frame, its origin on the hinge line and its +Y along it; the
   * hinge articulation the target rides when absent.
   */
  hinge?: IAutoMovieMotionFrameTarget;
}
