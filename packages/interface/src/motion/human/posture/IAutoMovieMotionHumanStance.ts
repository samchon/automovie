import type { IAutoMovieMotionHumanCrouch } from "../templates/interaction/IAutoMovieMotionHumanCrouch";
import type { IAutoMovieMotionHumanRest } from "../templates/everyday/IAutoMovieMotionHumanRest";
import type { IAutoMovieMotionHumanStand } from "../templates/locomotion/IAutoMovieMotionHumanStand";

/**
 * The standing postures: quiet standing, shifting weight, bending, crouching,
 * bracing, resting and curtsying.
 *
 * A planted posture computes no balance. A named rest or hold that fixes
 * parameter values is a preset, data spread into the law's parameters beside
 * the hold: the named rests (`IRestPreset`), such as arms crossed, hands on
 * the hips, parade rest or the thinker; the squat sit and taking cover
 * (`ICrouchPreset`); and the mountain pose (`IStandPreset`). A preset adds no
 * method.
 */

/** The parameter types of the Stance methods. */
export namespace IAutoMovieMotionHumanStance {
  /**
   * The places of both hands that a named rest fixes: the `left` and `right` of
   * `rest`. Spread into `rest`'s parameters with the hold; each named rest,
   * such as arms crossed, hands on the hips or in the pockets, parade rest,
   * hands clasped in front or behind the head, or the thinker, is its data.
   */
  export type IRestPreset = Pick<
    IAutoMovieMotionHumanRest.IParams,
    "left" | "right"
  >;

  /**
   * The hold that a named stand fixes: the `hold` of `stand`, in seconds.
   * Spread into `stand`'s parameters; the mountain pose is its data.
   */
  export type IStandPreset = Pick<IAutoMovieMotionHumanStand.IParams, "hold">;

  /**
   * The depth, heel position and hold that a named crouch fixes: the `depth`,
   * `heels` and `hold` of `crouch`. Spread into `crouch`'s parameters;
   * the squat sit and taking cover are its data, and
   * `AutoMovieMotionHumanStandingTransitions.squatSit` reads the squat sit.
   */
  export type ICrouchPreset = Pick<
    IAutoMovieMotionHumanCrouch.IParams,
    "depth" | "heels" | "hold"
  >;
}
