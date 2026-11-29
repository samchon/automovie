import type {
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanFirefighting,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanReceive,
  IAutoMovieMotionHumanRelease,
  IAutoMovieMotionHumanThrowObjectParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanChainStriking } from "./AutoMovieMotionHumanChainStriking";

/**
 * The chain methods a person performs with a partner or on an object: the
 * handshake, the high five and the kiss, a prop picked up, put down, handed
 * over and received, and an object thrown, caught or kicked.
 */
export class AutoMovieMotionHumanChainMutual extends AutoMovieMotionHumanChainStriking {
  /**
   * Shake hands with a partner standing within reach;
   * `AutoMovieMotionHumanChain.pair` appends both partners' handshakes
   * together.
   *
   * @param params The handshake's
   *   {@link IAutoMovieMotionHumanHandshake.IParams}. `partner` is required. The
   *   hand is `right` when absent. `count` is the pump cycles, a whole number
   *   of at least 1; 2 when absent. A `count` below 1 is a `parameter`
   *   refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public handshake(
    params: IAutoMovieMotionHumanHandshake.IParams,
    anchor?: string,
  ): this {
    return this.act("handshake", params, anchor);
  }

  /**
   * Meet a partner's hand at one shared point and instant.
   *
   * @param params The meeting's {@link IAutoMovieMotionHumanHighFive.IParams}.
   *   `partner` is required. The kind is `high` and the hand `right` when
   *   absent. A held `prop` meets at its `point` (`lip` when absent), as in a
   *   toast; `at` is a shared meeting point in world metres. A `prop` the hand
   *   does not hold, or a `point` the prop lacks, is an `affordance` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public highFive(
    params: IAutoMovieMotionHumanHighFive.IParams,
    anchor?: string,
  ): this {
    return this.act("highFive", params, anchor);
  }

  /**
   * Bring the lips to a partner's region by a lean and a neck flexion; the arms
   * stay free for a layer.
   *
   * @param params The kiss's {@link IAutoMovieMotionHumanKiss.IParams}.
   *   `partner` and `region` are required. The side is `right` when absent.
   *   `hold` is the seconds the lips stay, at least 0. A negative `hold`, or a
   *   hand-kiss role that names a region other than the back of a hand, is a
   *   `parameter` refusal; a region the mouth cannot reach by leaning is a
   *   `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public kiss(
    params: IAutoMovieMotionHumanKiss.IParams,
    anchor?: string,
  ): this {
    return this.act("kiss", params, anchor);
  }

  /**
   * Reach for a prop's grip affordance, grasp it and lift it.
   *
   * @param params The pick-up's {@link IAutoMovieMotionHumanPickUp.IParams}.
   *   `prop` and `handle` (its grip contact) are required. The hand is `right`
   *   when absent. `lift` is how far the wrist rises after the grasp, in
   *   metres; 0.1 when absent, or 0 when the other hand already holds the prop.
   *   A `handle` the prop does not declare, or a prop without collision shapes,
   *   is an `affordance` refusal, and a grip out of reach a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public pickUp(
    params: IAutoMovieMotionHumanPickUp.IParams,
    anchor?: string,
  ): this {
    return this.act("pickUp", params, anchor);
  }

  /**
   * Set a held prop down at a place and let go.
   *
   * @param params The placement, one of the
   *   {@link IAutoMovieMotionHumanPutDown.IParams} forms: `to`, the world point
   *   the prop's origin goes to, in metres; `on`, a performer's bone that wears
   *   it; or `onto`, a receiving socket that mounts it. An `onto` socket the
   *   receiving prop does not declare is an `affordance` refusal, and a socket
   *   the held prop cannot be brought onto is a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public putDown(
    params: IAutoMovieMotionHumanPutDown.IParams,
    anchor?: string,
  ): this {
    return this.act("putDown", params, anchor);
  }

  /**
   * Hand a held prop to a receiver, letting go only after the receiver's grip
   * closes; `AutoMovieMotionHumanChain.pair` appends both roles together.
   *
   * @param params The handover's
   *   {@link IAutoMovieMotionHumanHandoverAction.IParams}. `prop` (held by the
   *   giver on entry), `to` (the receiver) and `handle` (the grip the receiver
   *   takes) are required. `mass` is in kilograms. The outcome is a transfer
   *   when absent. A `handle` the prop does not declare, or a prop without
   *   collision shapes, is an `affordance` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public handOver(
    params: IAutoMovieMotionHumanHandoverAction.IParams,
    anchor?: string,
  ): this {
    return this.act("handOver", params, anchor);
  }

  /**
   * Take a prop a giver holds out; `AutoMovieMotionHumanChain.pair` appends
   * both roles together.
   *
   * @param params The receipt's {@link IAutoMovieMotionHumanReceive.IParams}.
   *   `prop`, `partner` (the giver) and `handle` (the grip taken) are required.
   *   Both hands are `right` when absent. `mass` is in kilograms, 0.09 when
   *   absent, and the outcome is `transfer` when absent. A `handle` the prop
   *   does not declare, or a prop without collision shapes, is an `affordance`
   *   refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public receive(
    params: IAutoMovieMotionHumanReceive.IParams,
    anchor?: string,
  ): this {
    return this.act("receive", params, anchor);
  }

  /**
   * Throw a held object overarm, underarm or as a toss along a ballistic path
   * to a target.
   *
   * @param params The throw's {@link IAutoMovieMotionHumanThrowObjectParams}.
   *   `target` is required. The style is `overarm` and the hand `right` when
   *   absent. `angle` is the release angle above the horizontal, in degrees;
   *   the style's own when absent. A target the throw cannot reach at that
   *   release angle is a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public throwObject(
    params: IAutoMovieMotionHumanThrowObjectParams,
    anchor?: string,
  ): this {
    return this.act("throwObject", params, anchor);
  }

  /**
   * Catch a thrown object where its path enters the reach, give with it and
   * hold it.
   *
   * @param params The catch's {@link IAutoMovieMotionHumanCatchObject.IParams}.
   *   `partner` (the anchor of the throw caught) and `ball` (the ball's prop
   *   subject) are required. Both hands catch when `hands` is absent, and one
   *   catch uses the `right` hand when `hand` is absent. A catch that starts
   *   too late to prepare is a `base` refusal; an object passing beyond the
   *   arms is a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public catchObject(
    params: IAutoMovieMotionHumanCatchObject.IParams,
    anchor?: string,
  ): this {
    return this.act("catchObject", params, anchor);
  }

  /**
   * Catch a launched ball at an interception on its realized flight.
   *
   * Name the launching action's anchor in `partner`. An explicit `intercept` is
   * the number of seconds after release. Otherwise the catch uses the ordinary
   * throw's approach. Begin the action at least 0.1 seconds before contact.
   * Performance planning can extend the hands' movement windows to fit the
   * speed bound while keeping contact on the flight clock.
   *
   * The fitted hand must meet the ball on that flight. Other contacts can
   * redirect the ball before the interception and refuse the catch. In an
   * ungloved two-hand catch over a ground gait, the distal thumbs open as the
   * secured ball comes toward the chest and return during the hold.
   *
   * @param params The catch's
   *   {@link IAutoMovieMotionHumanCatchObject.IStageParams}: `catchObject`'s
   *   parameters plus `intercept`, the seconds after release, positive, at
   *   which the hands meet the ball. An anchored action that does not launch
   *   the ball is a `participant` refusal; a prop that is not a portable,
   *   drag-free ball an `affordance` refusal; a flight the hands cannot meet a
   *   `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns A new chain with the staged catch appended.
   */
  public stageCatch(
    params: IAutoMovieMotionHumanCatchObject.IStageParams,
    anchor?: string,
  ): this {
    return this.act("stageCatch", params, anchor);
  }

  /**
   * Open a hand on what it holds: the prop leaves with the hand's velocity, or
   * a prop on a launcher leaves at the launcher's speed.
   *
   * @param params The release's {@link IAutoMovieMotionHumanRelease.IParams},
   *   all optional. The hand is `right` and the prop the one it holds at the
   *   entry when absent. `launch` sends a prop along its own line at a
   *   launcher's speed, as an arrow leaves a drawn string. A hand that holds
   *   nothing is an `affordance` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public release(
    params: IAutoMovieMotionHumanRelease.IParams = {},
    anchor?: string,
  ): this {
    return this.act("release", params, anchor);
  }

  /**
   * Kick a ball beside the support foot with the instep.
   *
   * @param params The kick's {@link IAutoMovieMotionHumanKickBall.IParams}.
   *   `ball` is required. The foot is `right` and the direction along the
   *   heading when absent. `speed` and `lift` are the ball's horizontal and
   *   upward launch speeds in m/s; `lift` is 0.3 when absent. A negative
   *   `speed` or `lift` is a `parameter` refusal, and a ball beyond the leg a
   *   `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public kickBall(
    params: IAutoMovieMotionHumanKickBall.IParams,
    anchor?: string,
  ): this {
    return this.act("kickBall", params, anchor);
  }

  /**
   * Take an extinguisher by its carrying handle, pull its pin with the free
   * hand by its ring, then aim, squeeze and sweep (OSHA's PASS).
   *
   * The pick-up is a vocabulary action, but the pin pull (`workHeld`) and the
   * sweep (`extinguish`) are not: register
   * `AutoMovieMotionHumanOperate.workHeld` and
   * `AutoMovieMotionHumanFirefighting.extinguish` in the performance's `laws`,
   * or the performance refuses the unknown names as `parameter` refusals.
   *
   * @param params The drill's {@link IAutoMovieMotionHumanFirefighting.IPass}:
   *   the extinguisher, the fire and the sweeps, and the carrying hand (`right`
   *   when absent).
   * @param anchor Optional id that other chains sync to or cut on; it names the
   *   sweep.
   * @returns The chain.
   */
  public pass(
    params: IAutoMovieMotionHumanFirefighting.IPass,
    anchor?: string,
  ): this {
    const { hand = "right", ...drill } = params;
    return this.pickUp({
      prop: params.prop,
      handle: "handle",
      hand,
      lift: 0.1,
    })
      .registered("workHeld", {
        type: "push",
        prop: params.prop,
        hand: hand,
        drive: [{ articulation: "pin", to: PIN }],
        push: "ring",
        duration: 0.5,
      })
      .registered("extinguish", drill, anchor);
  }
}

/*
 * The extinguisher's safety pin's pull, metres: `createFireExtinguisher`'s.
 */
const PIN: number = 0.04;
