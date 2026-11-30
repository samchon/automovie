import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRegrasp,
} from "@automovie/interface";

import { HumanRegrip } from "../../compose/internal/HumanRegrip";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A held object moved within or with the hand that holds it, without being put
 * down: turned about one of its own axes (a key in a lock, a cap), shifted to
 * another of its grips (a pen turned into a writing grip, a phone from a carry
 * grip to a texting grip), or rolled across the fingers (a coin). Rows name
 * each kind (`HumanRegrasp`).
 *
 * `twist`: the wrist does the turn and the grip holds. The hand, and the object
 * riding it with the offset stored at closure, rotate together about the
 * object's axis line, an affordance whose translation lies on the axis and
 * whose `+X` is its direction, so the object turns about its own axis only; the
 * angle is counter-clockwise looking down the axis.
 *
 * `regrip`: the object moves in the still hand from the grip it is held by to
 * the grip a named affordance takes (`HumanGrasp.hand`, the grip a pick-up of
 * that affordance would close), as the grip window's in-hand motion
 * (`HumanContactWindow.inHand`): its origin on a straight line in the hand and
 * its rotation along the shortest arc, both on one minimum-jerk profile.
 *
 * `roll`: the object rolls without slipping from the forefinger's pad to the
 * little finger's across the relaxed hand, turning about the palm's normal by
 * the distance over its radius (the affordance `axis`'s `radius`).
 *
 * This is the first pass the in-hand manipulation issue states for when the
 * literature gives no deterministic finger-gaiting rule that fits: the digits
 * keep the hand's shape while the object moves, so no digit lifts and replaces;
 * a schedule of digit contacts waits on that rule. A turn beyond the forearm's
 * range would need such regrips between turns.
 *
 * Every kind follows a minimum-jerk profile (Flash and Hogan 1985). Its
 * duration is 0.6 s for a quarter turn, a grip change or a roll across the hand
 * (provisional: a search for measured key-turning and in-hand manipulation
 * times found none), a twist's in proportion to its angle. The hand must hold
 * the object at entry, or the act is refused. Event `done` at the end; the hand
 * keeps the object after.
 */
export namespace regrasp {
  /*
   * The law's name, as productions register it.
   */
  export const name: string = "regrasp";

  /*
   * Cancel table: none declared.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {};

  /*
   * Plan the act: a twist's arm turns the hand and the object about the
   * object's axis (`HumanRegrip.twist`); a regrip's or a roll's arm stays
   * still while the grip window carries the object in the hand
   * (`HumanRegrip.inHand`).
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hand does not hold the object, a kind's input is missing or
   * names no affordance, or a twist's angle is none.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRegrasp.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const { prop: subject, hand: side, kind } = context.params;
    if (context.entry.holds[side] !== subject)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "hand",
        value: side,
        reason: `the ${side} hand does not hold ${subject} at the act's start`,
        fix: "take the object up in that hand first",
      });
    const angle: number =
      kind === "twist" ? need(context.params.angle, "angle") : 90;
    // A twist's time is in proportion to its angle, so a twist of none has no
    // time to turn in.
    if (Math.abs(angle) <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "angle",
        value: angle,
        reason: "a twist turns the held object by an angle other than none",
        fix: "give the twist's angle in degrees, positive or negative",
      });
    const duration: number = (QUARTER * Math.abs(angle)) / 90;
    const hold: IAutoMovieMotionHumanPosture = context.entry.posture;
    const still: IAutoMovieHumanLimbGoal = HumanRegrip.still(
      context,
      side,
    ).goal;
    const twisting:
      | ((progress: number) => IAutoMovieHumanLimbGoal)
      | undefined =
      kind === "twist"
        ? HumanRegrip.twist(
            context,
            side,
            subject,
            need(context.params.axis, "axis"),
            angle,
          )
        : undefined;
    const window: IAutoMovieMotionHumanContactWindow = {
      part: side === "left" ? "leftHand" : "rightHand",
      kind: "grip",
      from: 0,
      to: 1,
      support: { kind: "prop", subject },
      ...(kind === "twist" ? {} : { inHand: inHand(context) }),
    };
    return {
      duration,
      events: [{ name: "done", share: 1 }],
      contacts: [window],
      holds: [{ side, prop: subject, from: 1 }],
      posture: (seconds: number): IAutoMovieMotionHumanPosture => ({
        ...hold,
        limbs: {
          ...hold.limbs,
          [`${side}Arm`]:
            twisting === undefined ? still : twisting(seconds / duration),
        },
      }),
    };
  }

  /*
   * A regrip's or a roll's in-hand motion over the whole act, by share
   * (`HumanRegrip.inHand`).
   * Parameter context: The action's context.
   * Returns: The displacement by share.
   */
  export function inHand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRegrasp.IParams>,
  ): NonNullable<IAutoMovieMotionHumanContactWindow["inHand"]> {
    const { hand: side, kind, prop } = context.params;
    const move: (
      share: number,
    ) => IAutoMovieMotionHumanContactWindow.IInHandResult = HumanRegrip.inHand(
      context,
      side,
      prop,
      {
        type: kind === "regrip" ? "shift" : "roll",
        site: need(
          kind === "regrip" ? context.params.to : context.params.axis,
          kind === "regrip" ? "to" : "axis",
        ),
      },
    );
    return (share: number): IAutoMovieMotionHumanContactWindow.IInHandResult =>
      move(share);
  }
}

/*
 * Seconds for a quarter turn, a grip change or a roll across the hand
 * (provisional: no measured key-turning or in-hand manipulation time was
 * found).
 */
const QUARTER: number = 0.6;

/*
 * A required input, refused when absent.
 */
function need<T>(value: T | undefined, axis: string): T {
  if (value === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: null,
      reason: `this kind of regrasp needs ${axis}`,
      fix: `give ${axis}`,
    });
  return value;
}
