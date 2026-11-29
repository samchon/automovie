import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanShift,
  IAutoMovieMotionHumanSit,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanWallClimb,
} from "@automovie/interface";

import { wallClimbSupport } from "../climbing/internal/wallClimbSupport";
import { AutoMovieMotionHumanChainTravel } from "./AutoMovieMotionHumanChainTravel";

/**
 * The chain methods that change what the body rests on or how low it is: onto a
 * seat and off it, down to a low point, a crouch, a kneel and the floor.
 */
export class AutoMovieMotionHumanChainPosture extends AutoMovieMotionHumanChainTravel {
  /**
   * Sit down on a seat behind the performer.
   *
   * @param params The sitting's {@link IAutoMovieMotionHumanSit.IParams}. `seat`
   *   is required. The back is `upright` when absent. `hold` is the seconds
   *   seated after `seated`, at least 0; 1 when absent. A negative `hold` is a
   *   `parameter` refusal; leaning back on a seat without a backrest is an
   *   `affordance` refusal; and a performer not turned to face away from the
   *   seat is a `base` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public sit(params: IAutoMovieMotionHumanSit.IParams, anchor?: string): this {
    return this.act("sit", params, anchor);
  }

  /**
   * Stand up from the seat the performer sits on.
   *
   * @param params The rising's {@link IAutoMovieMotionHumanRise.IParams}, all
   *   optional. `to` is the side the performer stands on: ahead of an ordinary
   *   seat, and to the left of a seat sat astride, when absent.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public rise(
    params: IAutoMovieMotionHumanRise.IParams = {},
    anchor?: string,
  ): this {
    return this.act("rise", params, anchor);
  }

  /**
   * Edge sideways along the seat.
   *
   * @param params The shift's {@link IAutoMovieMotionHumanShift.IParams}. `by`
   *   is required: the distance along the seat in metres, positive toward the
   *   performer's left. `hold` is the seconds seated after; 0.5 when absent. A
   *   distance longer than one shift moves without stepping is a `parameter`
   *   refusal (shift several times), and a seat that holds a foot off the floor
   *   a `base` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public shift(
    params: IAutoMovieMotionHumanShift.IParams,
    anchor?: string,
  ): this {
    return this.act("shift", params, anchor);
  }

  /**
   * Bend down to bring a hand to a low point, feet planted.
   *
   * @param params The bend's {@link IAutoMovieMotionHumanBend.IParams}. `target`
   *   is required: the point the hand goes to. The hand is `right` and the
   *   strategy `auto` when absent. `hold` is the seconds at the target, at
   *   least 0; 0.5 when absent. A negative `hold` is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public bend(
    params: IAutoMovieMotionHumanBend.IParams,
    anchor?: string,
  ): this {
    return this.act("bend", params, anchor);
  }

  /**
   * Crouch or squat over the planted feet, hold, then stand again.
   *
   * @param params The crouch's {@link IAutoMovieMotionHumanCrouch.IParams}, all
   *   optional. The depth is `partial` when absent; the heels stay `flat` in a
   *   partial and rise (`up`) in a full squat. `hold` is the seconds at the
   *   lowest pose, at least 0; 1 when absent. A negative `hold` is a
   *   `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public crouch(
    params: IAutoMovieMotionHumanCrouch.IParams = {},
    anchor?: string,
  ): this {
    return this.act("crouch", params, anchor);
  }

  /**
   * Kneel on one knee, on both, or sit back on the heels, then rise.
   *
   * @param params The kneel's {@link IAutoMovieMotionHumanKneel.IParams}, all
   *   optional. One knee (`one`), the right one, when absent. `hold` is the
   *   seconds kneeling, at least 0; 1.5 when absent. The performer rises again
   *   unless `rise` is `false`. `at` places the first knee on a floor point. A
   *   negative `hold` is a `parameter` refusal, and an `at` out of the step's
   *   reach a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public kneel(
    params: IAutoMovieMotionHumanKneel.IParams = {},
    anchor?: string,
  ): this {
    return this.act("kneel", params, anchor);
  }

  /**
   * Lie down on the floor from standing, supine, prone or on a side.
   *
   * @param params The lying's {@link IAutoMovieMotionHumanLieDown.IParams}, all
   *   optional. The position is `supine` when absent. `hold` is the seconds
   *   lying, at least 0; 2 when absent. A negative `hold` is a `parameter`
   *   refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public lieDown(
    params: IAutoMovieMotionHumanLieDown.IParams = {},
    anchor?: string,
  ): this {
    return this.act("lieDown", params, anchor);
  }

  /**
   * Get up from the floor to standing: from the back, the front, or the hands
   * and knees.
   *
   * @param params The rising's {@link IAutoMovieMotionHumanGetUp.IParams}, all
   *   optional. From the back the pattern is `symmetric` when absent; from the
   *   front or the hands and knees it is always `rotation`. The lead side is
   *   `right` when absent. A body that does not start on the floor is a `base`
   *   refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public getUp(
    params: IAutoMovieMotionHumanGetUp.IParams = {},
    anchor?: string,
  ): this {
    return this.act("getUp", params, anchor);
  }

  /**
   * Move the body's weight across a sequence of supports, each stance's new
   * supports bearing before the old ones let go.
   *
   * @param params The sequence's {@link IAutoMovieMotionHumanSupport.IParams}.
   *   `stances` is required, in order; the body enters the first from where it
   *   stands. `on` is the surface that contacts naming `on` touch. An empty
   *   `stances`, or a contact naming `on` with no `on` given, is a `parameter`
   *   refusal; a support out of reach is a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public support(
    params: IAutoMovieMotionHumanSupport.IParams,
    anchor?: string,
  ): this {
    return this.act("support", params, anchor);
  }

  /**
   * Climb a wall on fixed holds: each stance of the route holds at least three
   * limbs on distinct holds. The route is turned into a `support` sequence of
   * stances and appended as that action, so its refusals are `support`'s.
   *
   * @param params The route's {@link IAutoMovieMotionHumanWallClimb}: `start`, a
   *   hold for each hand and foot, and `moves`, the one-limb hold changes in
   *   film order. An empty `moves` places only the starting stance.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public wallClimb(
    params: IAutoMovieMotionHumanWallClimb,
    anchor?: string,
  ): this {
    return this.support(wallClimbSupport(params), anchor);
  }
}
