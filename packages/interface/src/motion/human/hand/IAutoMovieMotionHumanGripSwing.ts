import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanOperateMechanismHinge } from "../templates/interaction/IAutoMovieMotionHumanOperateMechanismHinge";

/**
 * A mechanism swung about a hinge line (a door, a lid).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanGripSwing {
  /** The variant's tag. */
  type: "swing";

  /**
   * How far it swings.
   *
   * - A number: degrees from where it stands as the drive starts, positive in the
   *   sense `toward` names.
   * - `forwardStop`: to the upper stop of the hinge the target rides, as a lid is
   *   shut.
   * - `rest`: back to that hinge's zero.
   *
   * A swing to a stop takes no `load` and no `hinge` of its own.
   */
  angle: number | "forwardStop" | "rest";

  /**
   * Which way a positive number of degrees goes: right-handed about the hinge's
   * +Y, or the way that first carries the target along its outward normal, as a
   * pull does; `hinge` when absent. A swing to a stop does not read it.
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
