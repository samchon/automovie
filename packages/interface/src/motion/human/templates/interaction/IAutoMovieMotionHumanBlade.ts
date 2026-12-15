import type { IAutoMovieMotionHumanStep } from "../../foot/IAutoMovieMotionHumanStep";
import type { IAutoMovieMotionHumanSword } from "../activity/IAutoMovieMotionHumanSword";
import type { IAutoMovieMotionHumanSwordParry } from "../activity/IAutoMovieMotionHumanSwordParry";
import type { IAutoMovieMotionHumanTouch } from "./IAutoMovieMotionHumanTouch";

/** The parameter and preset types of the family's methods. */
export namespace IAutoMovieMotionHumanBlade {
  /**
   * The direction and step count a footwork preset fixes (`ADVANCE`, `RETREAT`,
   * `TRAVERSE`, `VOID_STEP`).
   */
  export type IFootworkPreset = Pick<
    IAutoMovieMotionHumanStep.IParams,
    "direction" | "steps"
  >;

  /** The hold, in seconds, a parry preset fixes (`BEAT`, `BIND`). */
  export type IHoldPreset = Pick<
    IAutoMovieMotionHumanSwordParry.IParry,
    "hold"
  >;

  /**
   * The share of the cut a feint preset delivers before it is withdrawn
   * (`FEINT`).
   */
  export type IFeintPreset = Pick<IAutoMovieMotionHumanSword.ICut, "feint">;

  /**
   * The line and striking tip a club blow preset fixes (`CLUB_SWING`,
   * `CLUB_STRIKE`).
   */
  export type IClubPreset = Pick<
    IAutoMovieMotionHumanSword.ICut,
    "from" | "tip"
  >;

  /**
   * The touch the reload preset fixes: the support hand's palm pressed once
   * (`RELOAD`).
   */
  export type IReloadPreset = Pick<
    IAutoMovieMotionHumanTouch.IParams,
    "effector" | "kind" | "count" | "hand"
  >;
}
