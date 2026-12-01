import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCarryHang,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Loads carried at the sides with the arms hanging, performed over a walk
 * (`AutoMovieMotionHumanChain.over`): a farmer's walk. Each hand that holds a
 * prop is let down until its arm hangs straight from the shoulder, just clear
 * of the thigh, and holds it there.
 *
 * Each hand's grip socket goes to the `hang` place (an arm hanging straight
 * from its shoulder, abducted just enough that the closed hand clears the
 * thigh's outer surface, read on the walk's posture each second so it rides
 * the body), reached by the reaching command (`AutoMovieMotionHumanReach.arm`)
 * over `SETTLE` seconds with the elbow hanging. The load pulls the arm
 * straight, so the goal takes the arm's whole length, and a hanging load
 * swings a little about where it hangs: anywhere within half a hand of it, as
 * `carry`'s one-handed hold allows. The props stay in the hands
 * (`AutoMovieMotionHumanCustody.carry`): the law grips them through its whole
 * length and leaves them held after.
 *
 * Events: `settled` once the loads hang, `SETTLE` seconds in, or halfway
 * through a carry shorter than two of them.
 */
export namespace carryHang {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "carryHang";

  /*
   * Cancel table: the arms may be taken over at any time.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  };

  /*
   * A carry of the arms is performed over a walk.
   */
  export const overlay: boolean = true;

  /*
   * Seconds the arms take to let the loads down (provisional).
   */
  export const SETTLE: number = 0.5;

  /*
   * Seconds a carry lasts when its parameters name none (provisional: a
   * farmer's walk set of a few seconds).
   */
  export const SECONDS: number = 3;

  /*
   * Plan a carry with hanging arms.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the carry's length is not positive.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarryHang.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return authored.plan(context);
  }
}

/*
 * The law, composed of the public commands.
 */
const authored: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCarryHang.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: carryHang.name,
    interrupts: carryHang.interrupts,
    overlay: carryHang.overlay,
    plan: act,
  });

/*
 * The act: the walk beneath, each holding arm let down and its prop kept.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarryHang.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanCarryHang.IParams = context.params;
  const duration: number = p.duration ?? carryHang.SECONDS;
  AutoMovieMotionHumanRefusal.Bound.above("duration", duration, 0, "s");
  // The loads settle over `SETTLE`, or half a shorter carry, and hang the rest.
  const settle: number = Math.min(carryHang.SETTLE, duration / 2);
  const phases: IAutoMovieMotionHumanPhases<CarryInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "settle", length: settle, fixed: true, event: false },
        { name: "settled", length: duration - settle, fixed: true },
      ],
    });
  const sides: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side: AutoMovieHumanSide): boolean => p[side] !== undefined,
  );
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: sides.flatMap(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart[] => [
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          side,
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side, surface: "grip" },
                target: { type: "place", name: "hang", side },
                margin: { type: "share", share: 1 },
                tolerance: {
                  position: {
                    type: "ball",
                    radius: context.body.measure.handBreadth / 2,
                  },
                },
              },
              at: "settled",
              until: "end",
            },
          ],
          // The hand closes round the handle, as `carry`'s one-handed hold.
          shape: "fist",
          elbow: { type: "preset", preset: "hang" },
          // Over the walk, the arm alone lets the load down: the walk keeps
          // the root and the trunk.
          recourse: [],
        }),
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: p[side]!,
          sides: [side],
          from: "start",
          to: "end",
        }),
      ],
    ),
    decisive: "settled",
  };
}

/*
 * The carry's instants.
 */
type CarryInstant = "start" | "settle" | "settled" | "end";
