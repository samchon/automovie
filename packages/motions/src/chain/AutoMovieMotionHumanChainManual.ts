import type {
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanRest,
  IAutoMovieMotionHumanSelfAction,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTypeText,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";

import { AutoMovieMotionHumanChainPosture } from "./AutoMovieMotionHumanChainPosture";

/**
 * The chain methods of the hands, the head and the eyes on the body's own
 * support: looking, gesturing, resting the hands, touching, the daily tasks at
 * the face, dressing, and working a tool, a surface, a mechanism or a
 * keyboard.
 */
export class AutoMovieMotionHumanChainManual extends AutoMovieMotionHumanChainPosture {
  /**
   * Stand and look at a target, turning the eyes, head and trunk.
   *
   * @param params The look's {@link IAutoMovieMotionHumanLook.IParams}. `target`
   *   is required. `duration` is in seconds and must be positive; the look ends
   *   0.6 s after it settles when absent. A `duration` of 0 or less is a
   *   `parameter` refusal, and so is a target outside the attended field of
   *   view that names no `cue` drawing the look.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public look(
    params: IAutoMovieMotionHumanLook.IParams,
    anchor?: string,
  ): this {
    return this.act("look", params, anchor);
  }

  /**
   * Make a communicative gesture of the hands, head or trunk.
   *
   * @param params The gesture's {@link IAutoMovieMotionHumanGesture.IParams}.
   *   `kind` is required; `target` is required by `point`. The hand is `right`
   *   when absent. `count` is a whole number of at least 1, `hold` the seconds
   *   held after the stroke (at least 0, 0 when absent) and `depth` a bow's
   *   depth in degrees (30 when absent). A value outside those ranges is a
   *   `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public gesture(
    params: IAutoMovieMotionHumanGesture.IParams,
    anchor?: string,
  ): this {
    return this.act("gesture", params, anchor);
  }

  /**
   * Stand with the hands at rest places (pockets, hips, crossed arms).
   *
   * @param params The rest's {@link IAutoMovieMotionHumanRest.IParams}, all
   *   optional. Each hand's place is `side` when absent. `hold` is in seconds
   *   and must be positive; 2 when absent. A `hold` of 0 or less is a
   *   `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public rest(
    params: IAutoMovieMotionHumanRest.IParams = {},
    anchor?: string,
  ): this {
    return this.act("rest", params, anchor);
  }

  /**
   * Lay a hand on a partner's or one's own region and move it there by a kind
   * of touch: a tap, a pat, a stroke, a rub, a press, a squeeze, a hold or a
   * scratch.
   *
   * @param params The touch's {@link IAutoMovieMotionHumanTouch.IParams}.
   *   `target` is required: the site touched on a person, the performer or a
   *   prop. The kind is `pat` and the effector the palm when absent. `count` is
   *   3 for a tap, pat, rub or scratch and 1 otherwise when absent; `hold` is
   *   the seconds the hand stays after them, at least 0. A negative `hold` is a
   *   `parameter` refusal, a region the hand cannot reach a `reach` refusal,
   *   and a `prop` the hand does not hold, or a `point` the prop lacks, an
   *   `affordance` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public touch(
    params: IAutoMovieMotionHumanTouch.IParams,
    anchor?: string,
  ): this {
    return this.act("touch", params, anchor);
  }

  /**
   * Perform a whole-body self action: a stretch, victory arms, a fist pump, a
   * neck or shoulder roll.
   *
   * @param params The action's {@link IAutoMovieMotionHumanSelfAction.IParams}.
   *   `kind` is required. The hand is `right` when absent. `count` is 3 for a
   *   pump and 2 for a roll when absent; a `count` below 1 is a `parameter`
   *   refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public selfAction(
    params: IAutoMovieMotionHumanSelfAction.IParams,
    anchor?: string,
  ): this {
    return this.act("selfAction", params, anchor);
  }

  /**
   * Append a hand-to-face task such as drinking, eating, reading or grooming.
   * Arrival cues such as `atMouth` mark the end of the approach. `taskEnd`
   * marks the end of the stroke, and `relax` opens the return.
   *
   * When supplied, `prop` must already be held in the acting hand and have the
   * requested contact. Drinking from a prop requires a grip prepared for use at
   * the mouth. The performance refuses an incompatible grip when it plans the
   * action.
   *
   * ```ts
   * actor.handToFace({ kind: "drink" });
   * ```
   *
   * @param params The task's {@link IAutoMovieMotionHumanHandToFace.IParams}.
   *   `kind` is required: a task by name, or a row of the production's own. The
   *   hand is `right` when absent; `count`, `hold` and the prop's `point` take
   *   the task's own values when absent. A negative `hold` is a `parameter`
   *   refusal; a `prop` the hand does not hold, or a `point` the prop lacks, is
   *   an `affordance` refusal; and a grip the arm cannot bring to the face is a
   *   `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public handToFace(
    params: IAutoMovieMotionHumanHandToFace.IParams,
    anchor?: string,
  ): this {
    return this.act("handToFace", params, anchor);
  }

  /**
   * Put on a hat or a pair of glasses with both hands.
   *
   * @param params The dressing's {@link IAutoMovieMotionHumanDress.IParams}.
   *   `item` and `prop` are required: the wearable is held since a pick-up, and
   *   its `wear` contact is put on the head. The hand is the one holding it
   *   when absent. A `prop` the hand does not hold is an `affordance` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public dress(
    params: IAutoMovieMotionHumanDress.IParams,
    anchor?: string,
  ): this {
    return this.act("dress", params, anchor);
  }

  /**
   * Work a one-handed tool in cycles over a work point: a hammer, a saw, a
   * spoon or a screwdriver.
   *
   * @param params The work's {@link IAutoMovieMotionHumanUseTool.IParams}.
   *   `tool`, `prop` (the held tool) and `on` (the work point) are required.
   *   The hand is the one holding `prop` when absent. `count` is the number of
   *   cycles, a whole number of at least 1; 4 when absent. A `count` below 1 is
   *   a `parameter` refusal; a tool whose working face lies inside the hand is
   *   an `affordance` refusal, and a work point on a moving support, which
   *   gives the tool's face no fixed goal, is a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public useTool(
    params: IAutoMovieMotionHumanUseTool.IParams,
    anchor?: string,
  ): this {
    return this.act("useTool", params, anchor);
  }

  /**
   * Wipe a level surface with the flat palm in circles.
   *
   * @param params The wipe's {@link IAutoMovieMotionHumanWipe.IParams}. `on` is
   *   required: the middle of the patch wiped, on the surface's top. The hand
   *   is `right` when absent. `count` is the number of circles, a whole number
   *   of at least 1; 3 when absent. A `count` below 1 is a `parameter` refusal,
   *   and a patch on a moving support a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public wipe(
    params: IAutoMovieMotionHumanWipe.IParams,
    anchor?: string,
  ): this {
    return this.act("wipe", params, anchor);
  }

  /**
   * Press a button, turn a knob, slide a drawer or swing a door by its handle.
   *
   * @param params The operation's {@link IAutoMovieMotionHumanOperate.IParams}.
   *   `kind` is required: the mechanism and its prop. The hand is `right` when
   *   absent. A mechanism the body cannot reach, including one that needs more
   *   lean than a carrying action allows, is a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public operate(
    params: IAutoMovieMotionHumanOperate.IParams,
    anchor?: string,
  ): this {
    return this.act("operate", params, anchor);
  }

  /**
   * Type a text on a keyboard with the index fingertips, holding the current
   * posture.
   *
   * @param params The typing's {@link IAutoMovieMotionHumanTypeText.IParams}.
   *   `keyboard` (the prop subject) and `text` (letters and spaces) are
   *   required. An empty text or a key the keyboard lacks is a `parameter`
   *   refusal; a keyboard without its `homeRow` and `keys` contacts, or with a
   *   key field too narrow, an `affordance` refusal; and a keyboard too far
   *   from the elbows' height or beyond the arms a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public typeText(
    params: IAutoMovieMotionHumanTypeText.IParams,
    anchor?: string,
  ): this {
    return this.act("typeText", params, anchor);
  }
}
