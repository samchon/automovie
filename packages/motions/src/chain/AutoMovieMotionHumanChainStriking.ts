import type {
  IAutoMovieMotionHumanBrace,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanFlinch,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanGive,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanKnee,
  IAutoMovieMotionHumanKnockdown,
  IAutoMovieMotionHumanPerturb,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanStagger,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanChainHostage } from "./AutoMovieMotionHumanChainHostage";

/**
 * The chain methods of a fight and of what a force does to a body: the guard
 * and its footwork, the strikes, the clinch, the defences, and the reactions to
 * a threat, a push or a blow.
 */
export class AutoMovieMotionHumanChainStriking extends AutoMovieMotionHumanChainHostage {
  /**
   * Take and hold the fighting stance with the gloves up.
   *
   * @param params The guard's {@link IAutoMovieMotionHumanGuard.IParams}, all
   *   optional. `duration` is the seconds held; 1 when absent, and never less
   *   than the 0.6 s the stance takes to set. The stance keeps the entry's
   *   leading side and the facing the entry's line when absent.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public guard(
    params: IAutoMovieMotionHumanGuard.IParams = {},
    anchor?: string,
  ): this {
    return this.act("guard", params, anchor);
  }

  /**
   * Step in the fighting stance, keeping the stance.
   *
   * @param params The footwork's {@link IAutoMovieMotionHumanStep.IParams}.
   *   `direction` is required, in the stance's own frame. `steps` is a whole
   *   number of at least 1; 1 when absent. `length` is each step's length in
   *   metres; `turn` is the heading change in degrees, positive to the left, at
   *   most 90 either way per step. A `steps` below 1, or a `length` or `turn`
   *   outside its range, is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public step(
    params: IAutoMovieMotionHumanStep.IParams,
    anchor?: string,
  ): this {
    return this.act("step", params, anchor);
  }

  /**
   * Bring a straight, hook or uppercut onto a target, or feint one.
   *
   * @param params The punch's {@link IAutoMovieMotionHumanPunch.IParams}.
   *   `technique` and `at` (what it strikes) are required. The hand is the lead
   *   for a straight or a hook and the rear for an uppercut when absent, and
   *   `accuracy` is `hit`. `feint` is the share of the delivery shown before
   *   returning, in (0, 1).
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public punch(
    params: IAutoMovieMotionHumanPunch.IParams,
    anchor?: string,
  ): this {
    return this.act("punch", params, anchor);
  }

  /**
   * Bring a round kick's shin or a push kick's foot onto a target, or feint
   * one.
   *
   * @param params The kick's {@link IAutoMovieMotionHumanKick.IParams}.
   *   `technique` and `at` are required. The leg is the rear for a round kick
   *   and the lead for a push kick when absent, and `accuracy` is `hit`.
   *   `feint` is the share of the delivery shown before returning, in (0, 1). A
   *   kick can be cut only into another kick, and only until its chamber; a cut
   *   elsewhere is a `cut` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public kick(
    params: IAutoMovieMotionHumanKick.IParams,
    anchor?: string,
  ): this {
    return this.act("kick", params, anchor);
  }

  /**
   * Drive a knee onto a target, in the clinch or free.
   *
   * @param params The strike's {@link IAutoMovieMotionHumanKnee.IParams}. `at`
   *   is required. The leg is the rear when absent. Contact comes about 0.22 s
   *   after the start at elite skill, followed by 0.65 s of recoil.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public knee(
    params: IAutoMovieMotionHumanKnee.IParams,
    anchor?: string,
  ): this {
    return this.act("knee", params, anchor);
  }

  /**
   * Bring the point of the elbow, the back of a spinning fist or the forehead
   * onto a target inside the punch's range.
   *
   * @param params The strike's {@link IAutoMovieMotionHumanCloseStrike.IParams}.
   *   `technique` and `at` are required. The arm is the rear when absent.
   *   `feint` is the share of the delivery shown before returning, in (0, 1).
   *   Delivery takes the cross's 0.31 s from launch to contact at elite skill.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public closeStrike(
    params: IAutoMovieMotionHumanCloseStrike.IParams,
    anchor?: string,
  ): this {
    return this.act("closeStrike", params, anchor);
  }

  /**
   * Bring the heel, the sole or the blade of the foot onto a target through a
   * chamber, beyond the round and push kicks, and recoil to the stance.
   *
   * @param params The strike's {@link IAutoMovieMotionHumanFootStrike.IParams}.
   *   `technique` and `at` are required. The leg is the rear when absent.
   *   `spin` adds a whole turn on the support foot (0.33 s more before contact)
   *   and `jump` leaves the floor at contact (0.15 s more). A target beyond the
   *   leg, such as a sweep's ankle out of range, is a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public footStrike(
    params: IAutoMovieMotionHumanFootStrike.IParams,
    anchor?: string,
  ): this {
    return this.act("footStrike", params, anchor);
  }

  /**
   * Take and hold a clinch grip on a partner: the neck tie, or collar and
   * sleeve.
   *
   * @param params The clinch's {@link IAutoMovieMotionHumanClinch.IParams}.
   *   `partner` is required. The grip is `plum` (the two-handed neck tie) and
   *   the hand `right` when absent. `hold` is the seconds the grip is held once
   *   both hands close, at least 0; 2 when absent. A negative `hold` is a
   *   `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public clinch(
    params: IAutoMovieMotionHumanClinch.IParams,
    anchor?: string,
  ): this {
    return this.act("clinch", params, anchor);
  }

  /**
   * Defend against one placed strike: a cover, parry, block, check or evasion.
   *
   * @param params The defence's {@link IAutoMovieMotionHumanDefend.IParams}.
   *   `kind` and `against` (the anchor of the strike answered) are required.
   *   The outcome is drawn from the defender's skill when absent, after a
   *   reaction time of about 0.29 s (elite) to 0.335 s (novice). An anchored
   *   action that does not strike this performer, or has no contact to defend,
   *   is a `participant` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public defend(
    params: IAutoMovieMotionHumanDefend.IParams,
    anchor?: string,
  ): this {
    return this.act("defend", params, anchor);
  }

  /**
   * Brace for an expected impact, push or falling body.
   *
   * @param params The brace's {@link IAutoMovieMotionHumanBrace.IParams}, all
   *   optional. The force comes from straight ahead and the kind is `impact`
   *   when absent. `hold` is how long the brace lasts, in seconds; 1.5 when
   *   absent.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public brace(
    params: IAutoMovieMotionHumanBrace.IParams = {},
    anchor?: string,
  ): this {
    return this.act("brace", params, anchor);
  }

  /**
   * Startle away from a threat or a blow.
   *
   * @param params The flinch's {@link IAutoMovieMotionHumanFlinch.IParams}, all
   *   optional. The threat is a place ahead of the performer when absent.
   *   `intensity` scales the size of the startle, not its timing; 1 when
   *   absent.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public flinch(
    params: IAutoMovieMotionHumanFlinch.IParams = {},
    anchor?: string,
  ): this {
    return this.act("flinch", params, anchor);
  }

  /**
   * Give way to a contact: the head turned aside by a slap, or the trunk
   * carried by a hand that pushes or pulls, then a return.
   *
   * @param params The reaction's {@link IAutoMovieMotionHumanGive.IParams}, all
   *   optional. The contact comes from a place ahead when absent; the part is
   *   the `head` and the way `away`. `intensity` scales the size, not the
   *   timing; 1 when absent, when the head turns 45 degrees. An `intensity`
   *   outside its range is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public give(
    params: IAutoMovieMotionHumanGive.IParams = {},
    anchor?: string,
  ): this {
    return this.act("give", params, anchor);
  }

  /**
   * Catch the body after a push with up to four unplanned recovery steps.
   *
   * @param params The push's {@link IAutoMovieMotionHumanStagger.IParams}.
   *   `speed` is required: the centre of mass's speed after the blow, in m/s;
   *   it decides the number of steps, each about 0.18 to 0.24 s. The push comes
   *   from a place ahead of the performer when `target` is absent.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public stagger(
    params: IAutoMovieMotionHumanStagger.IParams,
    anchor?: string,
  ): this {
    return this.act("stagger", params, anchor);
  }

  /**
   * Let the legs give way and go down to lie supine.
   *
   * @param params The fall's {@link IAutoMovieMotionHumanKnockdown.IParams}, all
   *   optional. The blow comes from a place ahead when `target` is absent.
   *   `hold` is the seconds lying after landing; 1 when absent. The back rests
   *   1.1 s after the start, so the action lasts 1.1 s plus `hold`.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public knockdown(
    params: IAutoMovieMotionHumanKnockdown.IParams = {},
    anchor?: string,
  ): this {
    return this.act("knockdown", params, anchor);
  }

  /**
   * Respond to the impulses on the body: absorb, step or fall as the impulse
   * decides, or as the author fixes.
   *
   * @param params The response's {@link IAutoMovieMotionHumanPerturb.IParams},
   *   all optional. The outcome is `auto`, decided by the impulse, when absent.
   *   A `thrown` outcome names the thrower (`partner`), the region the body
   *   turns over (`fulcrum`) and the body's region on it (`on`, the abdomen
   *   when absent). An impulse that needs more than one capture step is a
   *   `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public perturb(
    params: IAutoMovieMotionHumanPerturb.IParams = {},
    anchor?: string,
  ): this {
    return this.act("perturb", params, anchor);
  }
}
