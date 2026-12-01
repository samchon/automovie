import type { IAutoMovieMotionHumanDefend } from "./IAutoMovieMotionHumanDefend";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanTrunk } from "./IAutoMovieMotionHumanTrunk";

/**
 * An evasion by leaning: the head slipped aside or swayed back off the
 * strike's line (`AutoMovieMotionHumanWeapon.evade`).
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionHumanWeaponEvadeLean<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The defence, as `IAutoMovieMotionHumanDefend.Kind` describes it. */
  kind: Extract<IAutoMovieMotionHumanDefend.Kind, "slip" | "sway">;

  /**
   * The lean: aside, outside the punching arm, for a slip; back over the rear
   * foot for a sway, by the angle that takes the head off the line.
   */
  lean: IAutoMovieMotionHumanTrunk.ILean<Instant>;
}
