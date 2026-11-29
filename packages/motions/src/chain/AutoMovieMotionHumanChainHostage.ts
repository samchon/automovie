import type {
  IAutoMovieMotionHumanDisarm,
  IAutoMovieMotionHumanHostageHold,
} from "@automovie/interface";

import { AutoMovieMotionHumanChainManual } from "./AutoMovieMotionHumanChainManual";

/**
 * The chain methods of a hostage scene: the hold from behind, the hostage's
 * walk back with the holder, the disarm of a knife or a handgun and the armed
 * partner's hand giving the weapon up.
 *
 * These four actions are not in the built-in vocabulary. Register
 * `AutoMovieMotionHumanHostage.disarm`, `disarmed`, `hostageHold` and
 * `heldHostage` in the performance's `laws` before using these methods;
 * otherwise the performance refuses the unknown action name as a `parameter`
 * refusal. Their parameters are passed to the registered law as given.
 */
export class AutoMovieMotionHumanChainHostage extends AutoMovieMotionHumanChainManual {
  /**
   * Take a knife or a handgun from a resisting partner.
   *
   * @param params The disarm's {@link IAutoMovieMotionHumanDisarm.IParams}.
   *   `partner` (the armed partner), `prop` (the weapon the partner holds) and
   *   `kind` are required. The taking hand is the right when absent. `lever` is
   *   the seconds the lever turns the armed hand before its grip opens; 0.5
   *   when absent.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public disarm(
    params: IAutoMovieMotionHumanDisarm.IParams,
    anchor?: string,
  ): this {
    return this.registered("disarm", params, anchor);
  }

  /**
   * The armed partner's hand gives the weapon up at the defender's take.
   *
   * @param params The yield's {@link IAutoMovieMotionHumanDisarm.IYield}, both
   *   required: `partner`, the defender, and `of`, the anchor of the defender's
   *   disarm, at whose `taken` instant the armed hand opens.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public disarmed(
    params: IAutoMovieMotionHumanDisarm.IYield,
    anchor?: string,
  ): this {
    return this.registered("disarmed", params, anchor);
  }

  /**
   * Hold a hostage from behind: a free arm across the chest or neck, a held
   * weapon presented at the head or throat, the pair walking backward.
   *
   * @param params The hold's {@link IAutoMovieMotionHumanHostageHold.IParams}.
   *   `partner` (the hostage) is required. The free arm lies across the `chest`
   *   when absent. A held `prop` needs `point`, the weapon contact presented at
   *   `region` (`templeRight` when absent). `back` is how far the pair walks
   *   backward, in metres (0 when absent), over `duration` seconds (3 when
   *   absent).
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public hostageHold(
    params: IAutoMovieMotionHumanHostageHold.IParams,
    anchor?: string,
  ): this {
    return this.registered("hostageHold", params, anchor);
  }

  /**
   * Be the hostage of a hold: keep the posture and walk backward with the
   * holder.
   *
   * @param params The hostage's {@link IAutoMovieMotionHumanHostageHold.IHeld}:
   *   `partner`, the holder whose `hostageHold` this one follows.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public heldHostage(
    params: IAutoMovieMotionHumanHostageHold.IHeld,
    anchor?: string,
  ): this {
    return this.registered("heldHostage", params, anchor);
  }
}
