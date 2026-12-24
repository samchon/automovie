import type { IAutoMovieMotionHumanHandoverAction } from "../templates/interaction/IAutoMovieMotionHumanHandoverAction";
import type { IAutoMovieMotionHumanOperate } from "../templates/interaction/IAutoMovieMotionHumanOperate";
import type { IAutoMovieMotionHumanPutDown } from "../templates/interaction/IAutoMovieMotionHumanPutDown";
import type { IAutoMovieMotionHumanTouch } from "../templates/interaction/IAutoMovieMotionHumanTouch";
import type { IAutoMovieMotionHumanWalkParams } from "../templates/locomotion/IAutoMovieMotionHumanWalkParams";

/**
 * Open parameters of the gunDrill lexicon family, keyed by each runtime export
 * name: a field gun crew's duties.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconGunDrillParams {
  /** Cover the vent with the fingertips. */
  coverVent: Omit<IAutoMovieMotionHumanTouch.IParams, "effector" | "kind">;

  /** Sponge the bore. */
  spongeBore: IAutoMovieMotionHumanOperate.IParams;

  /** Pass the charge to the loader. */
  passCharge: IAutoMovieMotionHumanHandoverAction.IParams;

  /** Place the charge in the muzzle. */
  loadCharge: IAutoMovieMotionHumanPutDown.IParams;

  /** Ram the charge home. */
  ramCharge: IAutoMovieMotionHumanOperate.IParams;

  /** Prick the cartridge through the vent. */
  prickVent: IAutoMovieMotionHumanOperate.IParams;

  /** Run the gun up into battery. */
  runUp: IAutoMovieMotionHumanOperate.IParams;

  /** Lay the gun by its elevating screw. */
  layGun: IAutoMovieMotionHumanOperate.IParams;

  /** Hook the primer into the vent. */
  hookPrimer: IAutoMovieMotionHumanPutDown.IParams;

  /** Step clear of the wheels and the muzzle. */
  standClear: IAutoMovieMotionHumanWalkParams;

  /** Pull the lanyard. */
  pullLanyard: IAutoMovieMotionHumanOperate.IParams;
}
