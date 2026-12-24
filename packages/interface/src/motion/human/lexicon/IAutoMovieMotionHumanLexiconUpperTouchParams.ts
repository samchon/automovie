import type { IAutoMovieMotionHumanSelfAction } from "../templates/interaction/IAutoMovieMotionHumanSelfAction";
import type { IAutoMovieMotionHumanTouch } from "../templates/interaction/IAutoMovieMotionHumanTouch";
import type { IAutoMovieMotionHumanTuckHairParams } from "../templates/interaction/IAutoMovieMotionHumanTuckHairParams";

/**
 * Open parameters of the upperTouch lexicon family, keyed by each runtime
 * export name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconUpperTouchParams {
  /** `touch` of kind `tap`. */
  touchTap: Omit<IAutoMovieMotionHumanTouch.IParams, "kind">;

  /** `touch` of kind `pat`. */
  touchPat: Omit<IAutoMovieMotionHumanTouch.IParams, "kind">;

  /** `touch` of kind `stroke`. */
  touchStroke: Omit<IAutoMovieMotionHumanTouch.IParams, "kind">;

  /** `touch` of kind `rub`. */
  touchRub: Omit<IAutoMovieMotionHumanTouch.IParams, "kind">;

  /** `touch` of kind `press`. */
  touchPress: Omit<IAutoMovieMotionHumanTouch.IParams, "kind">;

  /** `touch` of kind `squeeze`. */
  touchSqueeze: Omit<IAutoMovieMotionHumanTouch.IParams, "kind">;

  /** `touch` of kind `hold`. */
  touchHold: Omit<IAutoMovieMotionHumanTouch.IParams, "kind">;

  /** `touch` of kind `scratch`. */
  touchScratch: Omit<IAutoMovieMotionHumanTouch.IParams, "kind">;

  /** `selfAction` of kind `stretch`. */
  selfStretch: Omit<IAutoMovieMotionHumanSelfAction.IParams, "kind">;

  /** `selfAction` of kind `victory`. */
  selfVictory: Omit<IAutoMovieMotionHumanSelfAction.IParams, "kind">;

  /** `selfAction` of kind `fistPump`. */
  selfFistPump: Omit<IAutoMovieMotionHumanSelfAction.IParams, "kind">;

  /** `selfAction` of kind `neckRoll`. */
  selfNeckRoll: Omit<IAutoMovieMotionHumanSelfAction.IParams, "kind">;

  /** `selfAction` of kind `shoulderRoll`. */
  selfShoulderRoll: Omit<IAutoMovieMotionHumanSelfAction.IParams, "kind">;

  /** Sweep hair behind an ear. */
  tuckHair: IAutoMovieMotionHumanTuckHairParams;
}
