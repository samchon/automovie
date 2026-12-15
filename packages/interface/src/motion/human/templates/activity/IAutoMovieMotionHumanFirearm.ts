import type { IAutoMovieMotionHumanGesture } from "../../authoring/IAutoMovieMotionHumanGesture";
import type { IAutoMovieMotionHumanPickUp } from "../interaction/IAutoMovieMotionHumanPickUp";
import type { IAutoMovieMotionHumanTouch } from "../interaction/IAutoMovieMotionHumanTouch";

/** The parameter and preset types of the family's methods. */
export namespace IAutoMovieMotionHumanFirearm {
  /**
   * The parameters of drawing a firearm: the pick up without the handle, the
   * lift and the use that the draw fixes.
   */
  export type IDrawFirearm = Omit<
    IAutoMovieMotionHumanPickUp.IParams,
    "handle" | "lift" | "use"
  >;

  /**
   * The touch the `REACH_HOLSTER` preset fixes: the right palm held on the
   * right hip for 0.3 s.
   */
  export type IReachHolsterPreset = Pick<
    IAutoMovieMotionHumanTouch.IParams,
    "target" | "effector" | "kind" | "hand" | "hold"
  >;

  /**
   * The gesture the `SURRENDER` preset fixes: the cheer held for 2 s with the
   * hands raised.
   */
  export type ISurrenderPreset = Pick<
    IAutoMovieMotionHumanGesture.IParams,
    "kind" | "hold"
  >;

  /**
   * The pick up the `DRAW` preset fixes: the grip, a lift of 0.15 m and the
   * bore continuing the forearm.
   */
  export type IDrawPreset = Pick<
    IAutoMovieMotionHumanPickUp.IParams,
    "handle" | "lift" | "use"
  >;
}
