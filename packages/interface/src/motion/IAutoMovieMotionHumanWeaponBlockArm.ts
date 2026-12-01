import type { IAutoMovieMotionHumanDefend } from "./IAutoMovieMotionHumanDefend";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanReach } from "./IAutoMovieMotionHumanReach";

/**
 * A block made with the arm: the glove, forearm or elbow reached onto the
 * strike's line (`AutoMovieMotionHumanWeapon.block`).
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionHumanWeaponBlockArm<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The defence, as `IAutoMovieMotionHumanDefend.Kind` describes it. */
  kind: Extract<
    IAutoMovieMotionHumanDefend.Kind,
    "cover" | "parry" | "elbowBlock" | "highBlock"
  >;

  /**
   * The arm's reach onto the line: its effector (the glove's palm, the
   * forearm or the elbow), its goal on the strike's line and its stages.
   */
  arm: IAutoMovieMotionHumanReach.IArm<Instant>;
}
