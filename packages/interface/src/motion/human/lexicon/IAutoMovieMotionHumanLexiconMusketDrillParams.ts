import type { IAutoMovieMotionHumanWeaponPresent } from "../templates/activity/IAutoMovieMotionHumanWeaponPresent";
import type { IAutoMovieMotionHumanOperate } from "../templates/interaction/IAutoMovieMotionHumanOperate";
import type { IAutoMovieMotionHumanPickUp } from "../templates/interaction/IAutoMovieMotionHumanPickUp";
import type { IAutoMovieMotionHumanPutDown } from "../templates/interaction/IAutoMovieMotionHumanPutDown";
import type { IAutoMovieMotionHumanTouch } from "../templates/interaction/IAutoMovieMotionHumanTouch";

/**
 * Open parameters of the musketDrill lexicon family, keyed by each runtime
 * export name: the 1764 Manual Exercise's musket drill.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconMusketDrillParams {
  /** Take the firelock by its butt in the left hand. */
  takeFirelock: Omit<IAutoMovieMotionHumanPickUp.IParams, "handle" | "hand">;

  /** Shoulder arms: the firelock carried shouldered in the left hand. */
  shoulderArms: Omit<
    IAutoMovieMotionHumanWeaponPresent.IPresent,
    "carriage" | "hand" | "hands"
  >;

  /** Order arms: set the butt down by the foot. */
  orderArms: IAutoMovieMotionHumanPutDown.IParams;

  /** Handle cartridge: take one from the pouch. */
  handleCartridge: Omit<IAutoMovieMotionHumanPickUp.IParams, "handle">;

  /** Bite the cartridge: its end brought to the mouth. */
  biteCartridge: Omit<IAutoMovieMotionHumanTouch.IParams, "target" | "point">;

  /** Prime: the cartridge brought to the pan. */
  prime: IAutoMovieMotionHumanTouch.IParams;

  /** Shut the pan: the frizzen closed. */
  shutPan: IAutoMovieMotionHumanOperate.IParams;

  /** Cast about: the musket brought before the body, the muzzle up. */
  castAbout: Omit<IAutoMovieMotionHumanWeaponPresent.IPresent, "carriage">;

  /** Charge with cartridge: the cartridge set into the muzzle. */
  charge: IAutoMovieMotionHumanPutDown.IParams;

  /** Draw the rammer from its pipe. */
  drawRammer: IAutoMovieMotionHumanOperate.IParams;

  /** Ram down the cartridge: the rod inserted into the bore and withdrawn. */
  ramDown: IAutoMovieMotionHumanOperate.IParams;

  /** Return the rammer to its pipe. */
  returnRammer: IAutoMovieMotionHumanPutDown.IParams;

  /** Seize: the right hand on the small of the stock. */
  seize: Omit<IAutoMovieMotionHumanPickUp.IParams, "handle" | "hand">;

  /** Recover: the firelock upright before the body, its butt at the left breast. */
  recover: Omit<IAutoMovieMotionHumanWeaponPresent.IPresent, "carriage">;

  /** Make ready: the cock drawn to full cock. */
  makeReady: IAutoMovieMotionHumanOperate.IParams;

  /** Present: the musket to the cheek on the line. */
  presentMusket: IAutoMovieMotionHumanWeaponPresent.IPresent;

  /** Fire: the trigger pulled, the lock falling. */
  fireMusket: IAutoMovieMotionHumanWeaponPresent.IWield;
}
