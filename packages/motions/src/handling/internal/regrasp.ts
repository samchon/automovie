import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyRegripRoll,
  IAutoMovieMotionHumanCustodyRegripShift,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRegrasp,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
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

  /**
   * Plan an in-hand turn, grip change or roll while retaining the same prop.
   * The `done` event ends the motion and the hand keeps its concluding grip.
   * Skill and seed do not change the requested move or its timing.
   */
  export const plan: (
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRegrasp.IParams>,
  ) => IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.law({
    name,
    interrupts,
    plan: author,
  }).plan;

  /** Read the local grip displacement of a grip change or roll by share. */
  export function inHand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRegrasp.IParams>,
  ): NonNullable<IAutoMovieMotionHumanContactWindow["inHand"]> {
    const { hand: side, kind, prop, to, axis } = context.params;
    const phases: ReturnType<typeof clock> = clock(context, QUARTER);
    const part: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanCustody.regrip(context, {
        phases,
        prop,
        side,
        move: shift(
          prop,
          kind === "regrip" ? need(to, "to") : need(axis, "axis"),
          kind === "regrip" ? "shift" : "roll",
        ),
        start: "start",
        end: "end",
      });
    return part.contacts![0]!.inHand!;
  }
}

function author(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRegrasp.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanRegrasp.IParams = context.params;
  if (context.entry.holds[p.hand] !== p.prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "hand",
      value: p.hand,
      reason: `the ${p.hand} hand does not hold ${p.prop} at the act's start`,
      fix: "take the object up in that hand first",
    });
  const move: IAutoMovieMotionHumanCustody.IRegripMove =
    p.kind === "twist"
      ? {
          type: "twist",
          axis: need(p.axis, "axis"),
          angle: need(p.angle, "angle"),
        }
      : p.kind === "regrip"
        ? shift(p.prop, need(p.to, "to"), "shift")
        : shift(p.prop, need(p.axis, "axis"), "roll");
  if (move.type === "twist" && move.angle === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "angle",
      value: move.angle,
      reason: "a twist turns the held object by an angle other than none",
      fix: "give the twist's angle in degrees, positive or negative",
    });
  const duration: number =
    move.type === "twist" ? (QUARTER * Math.abs(move.angle)) / 90 : QUARTER;
  const phases: ReturnType<typeof clock> = clock(context, duration);
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.regrip(context, {
        phases,
        prop: p.prop,
        side: p.hand,
        move,
        start: "start",
        end: "end",
      }),
    ],
  };
}

function clock(
  context: IAutoMovieMotionHumanActionContext,
  duration: number,
): IAutoMovieMotionHumanPhases<"start" | "end" | "move" | "done"> {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "move", length: duration, fixed: true, event: false }],
    names: { end: "done" },
  });
}

function shift(
  prop: string,
  site: string,
  type: "shift" | "roll",
):
  | IAutoMovieMotionHumanCustodyRegripShift
  | IAutoMovieMotionHumanCustodyRegripRoll {
  return { type, site: { type: "site", entity: prop, site } };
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
