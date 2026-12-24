import type { IAutoMovieMotionHumanGesture } from "../authoring/IAutoMovieMotionHumanGesture";
import type { IAutoMovieMotionHumanWeaponPresent } from "../templates/activity/IAutoMovieMotionHumanWeaponPresent";
import type { IAutoMovieMotionHumanTouch } from "../templates/interaction/IAutoMovieMotionHumanTouch";

/**
 * Open parameters of the firearm lexicon family, keyed by each runtime export
 * name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconFirearmParams {
  /** Reach for a holster at the right hip. */
  reachHolster: Omit<
    IAutoMovieMotionHumanTouch.IParams,
    "target" | "effector" | "kind" | "hand" | "hold"
  >;

  /** Level the weapon at the target and hold the aim. */
  takeAim: Omit<IAutoMovieMotionHumanWeaponPresent.IPresent, "carriage">;

  /** Low ready: the weapon before the body, the muzzle down ahead. */
  lowReady: Omit<IAutoMovieMotionHumanWeaponPresent.IPresent, "carriage">;

  /** High ready: the weapon before the chest, the muzzle up. */
  highReady: Omit<IAutoMovieMotionHumanWeaponPresent.IPresent, "carriage">;

  /** One shot: the trigger's press, the muzzle's rise and its return. */
  recoil: IAutoMovieMotionHumanWeaponPresent.IWield;

  /** Hands up at gunpoint. */
  surrender: Omit<IAutoMovieMotionHumanGesture.IParams, "kind" | "hold">;
}
