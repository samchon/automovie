import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidRegion } from "../skeleton/AutoMovieHumanoidRegion";
import type { AutoMovieHumanLimb } from "./AutoMovieHumanLimb";
import type { IAutoMovieMotionHumanWeapon } from "./IAutoMovieMotionHumanWeapon";

/** A partner's strike as read (`AutoMovieMotionHumanWeapon.incoming`). */
export interface IAutoMovieMotionHumanWeaponIncoming {
  /** Read. */
  success: true;

  /** The attacker's subject. */
  subject: string;

  /** The strike's timing, film seconds, for `defend`. */
  attack: IAutoMovieMotionHumanWeapon.IAttack;

  /** The attacker's striking limb; absent for a head strike. */
  limb?: AutoMovieHumanLimb;

  /** The region of the defender's body it drives at. */
  region: AutoMovieHumanoidRegion;

  /** Where the striking surface is at the read second, world metres. */
  from: IAutoMovieVector3;

  /** The point it drives at, world metres. */
  to: IAutoMovieVector3;
}
