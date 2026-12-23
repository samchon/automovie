import type { IAutoMovieMotionHumanSword } from "../templates/activity/IAutoMovieMotionHumanSword";
import type { IAutoMovieMotionHumanTouch } from "../templates/interaction/IAutoMovieMotionHumanTouch";

/**
 * Open parameters of the weaponMelee lexicon family, keyed by each runtime
 * export name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconWeaponMeleeParams {
  /** A club or a bat swung level at a person or a thing. */
  clubSwing: Omit<IAutoMovieMotionHumanSword.ICut, "from" | "tip">;

  /** A club or a baton brought down from overhead. */
  clubStrike: Omit<IAutoMovieMotionHumanSword.ICut, "from" | "tip">;

  /** A knife slashed across from the knife hand's side. */
  knifeSlash: Omit<IAutoMovieMotionHumanSword.ICut, "from">;

  /** A knife slashed back across from the off side. */
  knifeBackslash: Omit<IAutoMovieMotionHumanSword.ICut, "from">;

  /**
   * A knife driven forward, the point first, with the least advance that
   * reaches.
   */
  knifeStab: IAutoMovieMotionHumanSword.IAttack;

  /**
   * A knife held point down (taken by its `reverseGrip`) and driven down from
   * overhead.
   */
  stabOverhand: Omit<IAutoMovieMotionHumanSword.ICut, "from">;

  /**
   * A reload: the support hand's palm pressed once to the magazine well the
   * composition names.
   */
  reload: Omit<
    IAutoMovieMotionHumanTouch.IParams,
    "effector" | "kind" | "count" | "hand"
  >;
}
