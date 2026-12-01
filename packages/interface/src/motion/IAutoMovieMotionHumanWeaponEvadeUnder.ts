import type { IAutoMovieMotionHumanDefend } from "./IAutoMovieMotionHumanDefend";
import type { IAutoMovieMotionHumanDuck } from "./IAutoMovieMotionHumanDuck";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * An evasion under the strike: the head rolled below its line
 * (`AutoMovieMotionHumanWeapon.evade`).
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionHumanWeaponEvadeUnder<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The defence, as `IAutoMovieMotionHumanDefend.Kind` describes it. */
  kind: Extract<IAutoMovieMotionHumanDefend.Kind, "roll">;

  /** The duck: the strike's line as the edge, and the window under it. */
  under: IAutoMovieMotionHumanDuck.IUnder<Instant>;
}
