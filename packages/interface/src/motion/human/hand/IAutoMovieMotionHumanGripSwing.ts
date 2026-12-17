import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanOperateMechanismHinge } from "../templates/interaction/IAutoMovieMotionHumanOperateMechanismHinge";

/** A mechanism swung about a hinge line (a door, a lid). */
export interface IAutoMovieMotionHumanGripSwing {
  /** The variant's tag. */
  type: "swing";

  /** The swing, degrees, positive in the sense `toward` names. */
  angle: number;

  /**
   * Which way a positive swing goes: right-handed about the hinge's +Y, or the
   * way that first carries the target along its outward normal, as a pull does;
   * `hinge` when absent.
   */
  toward?: "hinge" | "normal";

  /**
   * The hinge's frame, its origin on the hinge line and its +Y along it; the
   * hinge articulation the target rides when absent.
   */
  hinge?: IAutoMovieMotionFrameTarget;

  /** The leaf's resistance and the hand's force budget; none when absent. */
  load?: IAutoMovieMotionHumanOperateMechanismHinge.ILoad;
}
