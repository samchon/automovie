import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRopeSkip,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
  IAutoMovieMotionHumanActionLaw,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IRopeSkipHopHop } from "./IRopeSkipHopHop";
import { ropeSkipHop } from "./ropeSkipHop";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStandKeys } from "../foot-support/prepareStandKeys";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { contact as humanSupportFrameContact } from "../carrier-support/human-support-frame/contact";

/**
 * One low two-foot hop in place, designed to accompany a single rope turn.
 * Register with `AutoMovieMotionHumanChain.extend({ ropeSkip })` and the performance's laws.
 *
 * The default cadence is 1.7 Hz, a frequency tested by Silva and Pellegrini
 * (2009). They measured 0.13 s from takeoff to the simultaneous-foot rope
 * crossing. The model places that crossing at the apex, giving 0.26 s flight.
 * The flight band and the flat-foot compression and handle pose are authored
 * choices for a low hop. The arm and fist angles stage the grip, and the
 * action's named instants let a prop producer author its own rope turn.
 * https://periodicos.ufsc.br/index.php/rbcdh/article/download/1980-0037.2009v11n4p379/10901
 */
export const ropeSkip = {
  name: "ropeSkip",
  interrupts: {
    stand: [{ window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 }],
    ropeSkip: [{ window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 }],
  },

  /**
   * Plan one bipedal support, flight, and recovery cycle using the entry's
   * ground stance. Both ankle goals and the root translate together in flight.
   */
  plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRopeSkip.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const hop: IRopeSkipHopHop = ropeSkipHop(context.params, context.offset);
    const { duration, takeoff, landed } = hop;
    if (
      context.entry.base.kind !== "standing" ||
      SIDES.some(
        (side: "left" | "right"): boolean =>
          !context.entry.feet[side].planted ||
          humanSupportFrameContact(
            context,
            side === "left" ? "leftFoot" : "rightFoot",
          ).kind !== "ground",
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: context.entry.base.kind,
        reason:
          "a two-foot rope hop starts with both feet planted on the ground",
        fix: "enter the hop from a two-foot ground stand",
      });
    if (
      SIDES.some(
        (side: "left" | "right"): boolean =>
          context.entry.holds[side] !== undefined,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "channel",
        axis: "hands",
        value: context.entry.holds,
        reason: "the authored handle pose claims both hands",
        fix: "put down the held prop before entering the hop",
      });

    const takeoffShare: number = takeoff / duration;
    const landedShare: number = landed / duration;

    const stance: IAutoMovieMotionHumanPosture =
      prepareStandKeys(context, takeoff).settled();
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...stance.joints };
    joints.leftUpperArm = [0, 15, 0];
    joints.leftLowerArm = [80, 0, 0];
    Object.assign(joints, HumanHandShape("left", "fist"));
    joints.rightUpperArm = [0, 15, 0];
    joints.rightLowerArm = [80, 0, 0];
    Object.assign(joints, HumanHandShape("right", "fist"));
    const grounded: Record<"left" | "right", IAutoMovieHumanLimbGoal> = {
      left: stance.limbs.leftLeg!,
      right: stance.limbs.rightLeg!,
    };

    return {
      end: duration,
      events: hop.events,
      contact: "ropeUnder",
      contacts: SIDES.flatMap(
        (side: "left" | "right"): IAutoMovieMotionHumanContactWindow[] => [
          {
            part: side === "left" ? "leftFoot" : "rightFoot",
            kind: "plant",
            support: { kind: "ground" },
            start: 0,
            end: takeoffShare,
          },
          {
            part: side === "left" ? "leftFoot" : "rightFoot",
            kind: "plant",
            support: { kind: "ground" },
            start: landedShare,
            end: 1,
          },
        ],
      ),
      posture(t: number): IAutoMovieMotionHumanPosture {
        const clamped: number = Math.min(duration, Math.max(0, t));
        const airborne: boolean = takeoff <= clamped && clamped < landed;
        const offset: IAutoMovieVector3 = {
          x: 0,
          y: hop.lift(clamped),
          z: 0,
        };
        function lifted(goal: IAutoMovieHumanLimbGoal): IAutoMovieHumanLimbGoal {
          return airborne
            ? {
                point: AutoMovieEngineVector3.add(goal.point, offset),
                bend: AutoMovieEngineVector3.add(goal.bend, offset),
                rotation: goal.rotation!,
              }
            : goal;
        }
        return {
          ...stance,
          root: AutoMovieEngineVector3.add(stance.root, offset),
          joints,
          limbs: {
            ...stance.limbs,
            leftLeg: lifted(grounded.left),
            rightLeg: lifted(grounded.right),
          },
        };
      },
    };
  },
} satisfies IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRopeSkip.IParams>;

/**
 * The two sides that share each support and flight phase.
 */
const SIDES = ["left", "right"] as const;
