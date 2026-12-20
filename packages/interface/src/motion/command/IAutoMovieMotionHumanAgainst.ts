import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";

/**
 * A fact of another performer's placed action that decides which inputs an
 * answering action plays. The compiler reads it once, as the action is entered.
 */
export type IAutoMovieMotionHumanAgainst =
  | IAutoMovieMotionHumanAgainst.IStrikes
  | IAutoMovieMotionHumanAgainst.IWields
  | IAutoMovieMotionHumanAgainst.ITakes;

/** The variants of {@link IAutoMovieMotionHumanAgainst}. */
export namespace IAutoMovieMotionHumanAgainst {
  /**
   * Whether the other action strikes a region of the performer's head, or one
   * that names no side of the body. An action that strikes nothing of the
   * performer is refused.
   */
  export interface IStrikes {
    /** The variant's tag. */
    readonly type: "strikes";

    /** The anchor of the other performer's action. */
    readonly against: IAutoMovieMotionPerformance.IActionKey;

    /**
     * The fact: the struck region lies on the head (`head`), or names no side
     * of the body (`median`).
     */
    readonly region: "head" | "median";
  }

  /** Whether the other action wields a held blade or implement. */
  export interface IWields {
    /** The variant's tag. */
    readonly type: "wields";

    /** The anchor of the other performer's action. */
    readonly against: IAutoMovieMotionPerformance.IActionKey;
  }

  /** Whether the other action lets the parry that meets it take its blade. */
  export interface ITakes {
    /** The variant's tag. */
    readonly type: "takes";

    /** The anchor of the other performer's action. */
    readonly against: IAutoMovieMotionPerformance.IActionKey;
  }
}
