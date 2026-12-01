import type { IAutoMovieMotionHumanDefend } from "./IAutoMovieMotionHumanDefend";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanReach } from "./IAutoMovieMotionHumanReach";

/**
 * A block made with the leg: the shin lifted and turned into a kick, a check
 * (`AutoMovieMotionHumanWeapon.block`).
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionHumanWeaponBlockLeg<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The defence, as `IAutoMovieMotionHumanDefend.Kind` describes it. */
  kind: Extract<IAutoMovieMotionHumanDefend.Kind, "check">;

  /** The leg's reach: the shin's goal on the kick's line and its stages. */
  leg: IAutoMovieMotionHumanReach.ILeg<Instant>;
}
