import type { IAutoMovieMotionHumanWeaponPresent } from "../templates/activity/IAutoMovieMotionHumanWeaponPresent";
import type { IAutoMovieMotionHumanPickUp } from "../templates/interaction/IAutoMovieMotionHumanPickUp";
import type { IAutoMovieMotionHumanPutDown } from "../templates/interaction/IAutoMovieMotionHumanPutDown";

/**
 * Open parameters of the weaponFirearm lexicon family, keyed by each runtime
 * export name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconWeaponFirearmParams {
  /** Present a firearm, the weapon-present law under its firearm name. */
  present: IAutoMovieMotionHumanWeaponPresent.IPresent;

  /** Fire one shot, the weapon-fire law under its firearm name. */
  fire: IAutoMovieMotionHumanWeaponPresent.IWield;

  /**
   * Draw: take the holstered firearm by its grip, the bore continuing the
   * forearm, and lift it clear. The composition gives the firearm (`prop`).
   */
  draw: Omit<IAutoMovieMotionHumanPickUp.IParams, "handle" | "lift" | "use">;

  /**
   * Holster: put the firearm back where the composition says its holster holds
   * it (`prop` and `at`).
   */
  holster: IAutoMovieMotionHumanPutDown.IParams;
}
