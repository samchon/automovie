import type {
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanCarry,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanJump,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanStepOver,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanChainCore } from "./AutoMovieMotionHumanChainCore";

/**
 * The chain methods of standing and travelling: quiet standing, the gaits over
 * the floor, and travel over stairs, a ladder, an obstacle and the floor
 * itself.
 */
export class AutoMovieMotionHumanChainTravel extends AutoMovieMotionHumanChainCore {
  /**
   * Stand quietly: a beat between actions, not a held pose.
   *
   * @param params The stand's {@link IAutoMovieMotionHumanStand.IParams}, all
   *   optional. `hold` is in seconds and must be positive; 1.5 when absent.
   *   `sway` is the postural sway in metres, at least 0; the performer's own
   *   when absent. `on` names a moving support to stand on. A `hold` of 0 or
   *   less, or a negative `sway`, is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public stand(
    params: IAutoMovieMotionHumanStand.IParams = {},
    anchor?: string,
  ): this {
    return this.act("stand", params, anchor);
  }

  /**
   * Walk to a floor point in whole steps and stop with the feet side by side.
   *
   * @param params The walk's {@link IAutoMovieMotionHumanWalkParams}. `to` is
   *   required: the floor point to stop at, in world metres. The pace is
   *   `normal` (about 1.5 m/s) when absent. A `stride` outside [0.6, 1.3], an
   *   `armSwing` outside [0, 2] or `elbows` outside 0 to 30 degrees is a
   *   `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public walk(params: IAutoMovieMotionHumanWalkParams, anchor?: string): this {
    return this.act("walk", params, anchor);
  }

  /**
   * Run to a floor point at a jog, a run or a sprint.
   *
   * @param params The run's {@link IAutoMovieMotionHumanRun.IParams}. `to` is
   *   required: the floor point to stop at, in world metres. The pace is `run`
   *   (about 3.4 m/s) when absent. `stride`, `armSwing` and `elbows` take the
   *   walk's ranges, and a value outside them is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public run(params: IAutoMovieMotionHumanRun.IParams, anchor?: string): this {
    return this.act("run", params, anchor);
  }

  /**
   * Jump to a floor point: push off a planted foot, fly and land on both feet.
   *
   * @param params The jump's {@link IAutoMovieMotionHumanJump.IParams}. `to` is
   *   required: the landing point in world metres, at the landing surface's
   *   height. `apex` is the flight's height above take-off in metres; 0.06 hip
   *   heights plus a tenth of the jump's length when absent. A jump entered
   *   with neither foot planted is a `base` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public jump(
    params: IAutoMovieMotionHumanJump.IParams,
    anchor?: string,
  ): this {
    return this.act("jump", params, anchor);
  }

  /**
   * Walk up to a person, prop or point and stop at an interpersonal gap.
   *
   * @param params The approach's {@link IAutoMovieMotionHumanApproach.IParams}.
   *   `target` is required. `at` is the gap from the chest to the target, in
   *   metres or a named distance band; `personal` when absent. The pace is
   *   `normal` when absent. Following (`track`) or a side (`from`) given for a
   *   target that is not a person, or a target already nearer than the gap, is
   *   a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public approach(
    params: IAutoMovieMotionHumanApproach.IParams,
    anchor?: string,
  ): this {
    return this.act("approach", params, anchor);
  }

  /**
   * Walk while carrying a load in one hand, a box in both, a child on the hip,
   * or pushing a cart.
   *
   * @param params The carry's {@link IAutoMovieMotionHumanCarry.IParams}. `to`
   *   (the floor point walked to, world metres) and `kind` (how the load is
   *   held) are required. `load` is the load's mass as a share of the body's,
   *   in [0, 0.25]; 0.1 when absent. A `load` outside that range is a
   *   `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public carry(
    params: IAutoMovieMotionHumanCarry.IParams,
    anchor?: string,
  ): this {
    return this.act("carry", params, anchor);
  }

  /**
   * Move a heavy load by its two handles: push it ahead, pull it walking
   * backward or drag it behind, or press it and not move it.
   *
   * @param params The move's {@link IAutoMovieMotionHumanPushPull.IParams}.
   *   `prop` and `way` are required. A load that moves needs `to`, the floor
   *   point walked to in world metres; a load pressed in place (`moves: false`)
   *   needs `duration`, in seconds. Leaving out the one the move needs is a
   *   `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public pushPull(
    params: IAutoMovieMotionHumanPushPull.IParams,
    anchor?: string,
  ): this {
    return this.act("pushPull", params, anchor);
  }

  /**
   * Climb a flight of stairs up or down, step over step or step by step.
   *
   * @param params The climb's {@link IAutoMovieMotionHumanClimbStairs.IParams}:
   *   the flight (treads, riser, tread depth, direction), the stepping pattern
   *   (`stepOverStep` when absent) and the leading foot (`right` when absent).
   *   `on` names a moving flight, such as an escalator, that carries the
   *   climb.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public climbStairs(
    params: IAutoMovieMotionHumanClimbStairs.IParams,
    anchor?: string,
  ): this {
    return this.act("climbStairs", params, anchor);
  }

  /**
   * Step over a low obstacle ahead, lead foot then trail foot.
   *
   * @param params The step's {@link IAutoMovieMotionHumanStepOver.IParams}.
   *   `obstacle` is required: the prop subject of a kerb or a hurdle whose
   *   contacts declare its near edge, height and depth. The lead foot is
   *   `right` when absent.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public stepOver(
    params: IAutoMovieMotionHumanStepOver.IParams,
    anchor?: string,
  ): this {
    return this.act("stepOver", params, anchor);
  }

  /**
   * Get down onto hands and knees and crawl in the diagonal pattern, crawl on
   * the hands and feet with the knees off the floor (`bear`), or walk the hands
   * out to a plank and the feet in to them (`inchworm`).
   *
   * @param params The crawl's {@link IAutoMovieMotionHumanCrawl.IParams}, all
   *   optional. `kind` is `knees` when absent. `count` is the number of crawl
   *   cycles, a whole number of at least 1; 3 when absent, each about 1.2 s for
   *   an adult. A `count` below 1 is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public crawl(
    params: IAutoMovieMotionHumanCrawl.IParams = {},
    anchor?: string,
  ): this {
    return this.act("crawl", params, anchor);
  }

  /**
   * Climb a fixed ladder in the four-beat pattern, three limbs always on it.
   *
   * @param params The climb's {@link IAutoMovieMotionHumanClimbLadder.IParams}.
   *   `ladder` is required: a fixture prop whose rungs are its contacts `rung1`
   *   upward. `rungs` is how many rungs the feet climb, a whole number of at
   *   least 1; 3 when absent. A `rungs` below 1 is a `parameter` refusal, and a
   *   ladder that is not a fixture, or declares fewer than two rungs, an
   *   `affordance` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public climbLadder(
    params: IAutoMovieMotionHumanClimbLadder.IParams,
    anchor?: string,
  ): this {
    return this.act("climbLadder", params, anchor);
  }
}
