import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { poseBones } from "../../posture/internal/poseBones";
import { AutoMovieMotionHumanBase as HeldBase } from "../internal/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanLeg } from "../internal/AutoMovieMotionHumanLeg";
import { composeMotionHumanAction } from "../internal/composeMotionHumanAction";
import { hangHands } from "./hangHands";

/*
 * A body braced on a rigid frame by both hands and both feet (a fixed ladder,
 * monkey bars, a climbing wall's big holds), planned in closed form: the
 * private solver behind `AutoMovieMotionHumanBase.hang` with `braced`.
 *
 * Every stance holds each hand on a grip point and each foot on a foothold
 * (a rung's crown, or the floor it still stands on). Between two stances only
 * the limbs whose holds change move: a foot on its ball-to-ball arc
 * (`AutoMovieMotionHumanLeg.prepareArc`), a hand on a straight path, each
 * drawn back off the frame along its normal by the defaults key
 * `hang.clearance` at mid-move (`sin(pi u)`), on minimum-jerk progress (Flash
 * and Hogan 1985). The root stays `hang.back` leg lengths behind the frame's
 * grip plane, square to it, and
 * rises with the feet' mean ankle height; it is lowered wherever a planted
 * leg could not reach its foot with the knee `lowerHumanPosture.KNEE` bent.
 * Over the first stance's move the root and the heading come from the entry
 * to that place, and the hands from where they hung. Each limb's goal is
 * fitted by the posture's own two-bone closed form, so a key costs no
 * multi-contact search (the ladder law's method before the hang base).
 */
export namespace hangBraced {
  /*
   * One hold of a braced stance.
   */
  export interface IHold {
    /*
     * The contact point, world metres: a grip's point on its bar, or a foot's
     * ball on its foothold.
     */
    point: IAutoMovieVector3;

    /*
     * The frame's outward unit normal at the hold, toward the body.
     */
    normal: IAutoMovieVector3;

    /*
     * The bar's unit axis at a hand hold.
     */
    along: IAutoMovieVector3;

    /*
     * Whether a foot stands on the floor it entered on (its entry placement).
     */
    floor: boolean;

    /*
     * The support the contact window names.
     */
    support: IAutoMovieMotionHumanContactWindow["support"];
  }

  /*
   * One braced stance: its instant and each limb's hold.
   */
  export interface IStance {
    /*
     * Seconds since the action's start the stance is reached.
     */
    seconds: number;

    /*
     * Each limb's hold.
     */
    holds: Readonly<Record<Limb, IHold>>;
  }

  /*
   * A braced limb.
   */
  export type Limb = "leftHand" | "rightHand" | "leftFoot" | "rightFoot";

  /*
   * Plan a braced hang over the act's clock.
   * Parameter context: The act's context.
   * Parameter clock: The act's clock; the plan lasts its duration.
   * Parameter stances: The stances in order, the last held to the end.
   * Returns: The base plan.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext,
    clock: IAutoMovieMotionClock,
    stances: readonly IStance[],
  ): IAutoMovieMotionHumanActionPlan {
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const duration: number = clock.duration;
    const leg: number = body.measure.thigh + body.measure.shank;
    const clearance: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "hang.clearance" });
    const back: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "hang.back" });
    const clear: number = clearance.value;

    // The grip plane: the mean hand hold, faced from the body's side. The
    // holds' mean outward normal gives that side where it lies nearer level
    // than upright (a rung's front); a bar held from above (its normal up)
    // is faced from where the body enters.
    const hands: IHold[] = stances.flatMap(
      (stance: IStance): IHold[] => [stance.holds.leftHand, stance.holds.rightHand],
    );
    const centre: IAutoMovieVector3 = mean(hands.map((h: IHold): IAutoMovieVector3 => h.point));
    const normal: IAutoMovieVector3 = mean(
      hands.map((h: IHold): IAutoMovieVector3 => h.normal),
    );
    const out: IAutoMovieVector3 =
      Math.hypot(normal.x, normal.z) >= Math.abs(normal.y)
        ? level(normal)
        : level(AutoMovieEngineVector3.subtract(entry.root, centre));
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      { x: centre.x, y: 0, z: centre.z },
      AutoMovieEngineVector3.scale(out, back.value * leg),
    );
    const yaw: number = (Math.atan2(-out.x, -out.z) * 180) / Math.PI;
    const facing: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      yaw,
    );

    // Each foot's placement at each stance, and its leg goal reader.
    function placed(side: AutoMovieHumanSide, hold: IHold): IAutoMovieMotionHumanFoot.IPlacement {
      return hold.floor
        ? context.entry.feet[side]
        : ball[side](hold.point);
    }
    const ball: Record<AutoMovieHumanSide, (at: IAutoMovieVector3) => IAutoMovieMotionHumanFoot.IPlacement> = {
      left: HumanFoot.prepareAt(body, "left", "ball", HumanFoot.heading(facing), 0),
      right: HumanFoot.prepareAt(body, "right", "ball", HumanFoot.heading(facing), 0),
    };
    const goals: Record<AutoMovieHumanSide, ReturnType<typeof AutoMovieMotionHumanLeg.preparePlacement>> = {
      left: AutoMovieMotionHumanLeg.preparePlacement(body, "left", facing),
      right: AutoMovieMotionHumanLeg.preparePlacement(body, "right", facing),
    };
    const reachDrop: ReturnType<typeof lowerHumanPosture.prepareShort> =
      lowerHumanPosture.prepareShort(body, lowerHumanPosture.KNEE);
    const grips: Record<AutoMovieHumanSide, ReturnType<typeof hangHands>[]> = {
      left: stances.map((s: IStance): ReturnType<typeof hangHands> =>
        hangHands(body, s.holds.leftHand.normal, s.holds.leftHand.along),
      ),
      right: stances.map((s: IStance): ReturnType<typeof hangHands> =>
        hangHands(body, s.holds.rightHand.normal, s.holds.rightHand.along),
      ),
    };
    const feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement[]> = {
      left: stances.map((s: IStance) => placed("left", s.holds.leftFoot)),
      right: stances.map((s: IStance) => placed("right", s.holds.rightFoot)),
    };
    const arcs: Record<AutoMovieHumanSide, (((u: number) => IAutoMovieMotionHumanFoot.IPlacement) | null)[]> = {
      left: feet.left.map((to, i) => (i === 0 ? null : AutoMovieMotionHumanLeg.prepareArc(feet.left[i - 1]!, to, clear))),
      right: feet.right.map((to, i) => (i === 0 ? null : AutoMovieMotionHumanLeg.prepareArc(feet.right[i - 1]!, to, clear))),
    };

    // Where a limb is at a second: its stance index, and its progress when it
    // moves into that stance.
    function at(limb: Limb, seconds: number): IAt {
      const k: number = stances.findIndex((s: IStance): boolean => seconds <= s.seconds);
      if (k < 0) return { index: stances.length - 1, u: 1 };
      const opens: number = k === 0 ? 0 : stances[k - 1]!.seconds;
      const moves: boolean =
        k === 0 || !same(stances[k - 1]!.holds[limb], stances[k]!.holds[limb]);
      if (!moves) return { index: k, u: 1 };
      const span: number = stances[k]!.seconds - opens;
      return {
        index: k,
        u: span <= 0 ? 1 : AutoMovieEngineMotionSampling.minimumJerkShare((seconds - opens) / span),
      };
    }
    const reach: number = stances[0]!.seconds;
    function settle(seconds: number): number {
      return reach <= 0
        ? 1
        : AutoMovieEngineMotionSampling.minimumJerkShare(Math.min(1, seconds / reach));
    }

    function foot(side: AutoMovieHumanSide, seconds: number): IAutoMovieMotionHumanFoot.IPlacement {
      const where: IAt = at(`${side}Foot`, seconds);
      if (where.u >= 1 || where.index === 0) return feet[side][where.index]!;
      const placement: IAutoMovieMotionHumanFoot.IPlacement = arcs[side][where.index]!(where.u);
      return {
        ...placement,
        ankle: AutoMovieEngineVector3.add(
          placement.ankle,
          AutoMovieEngineVector3.scale(out, clear * Math.sin(Math.PI * where.u)),
        ),
      };
    }
    // The hands leave from where the entry pose holds them.
    const shown: ReturnType<typeof poseBones> = poseBones(body, context.entry.pose);
    const handEntry: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: shown.get("leftHand")!.worldPosition,
      right: shown.get("rightHand")!.worldPosition,
    };
    function grip(side: AutoMovieHumanSide, seconds: number): IAutoMovieVector3 {
      const limb: Limb = `${side}Hand`;
      const where: IAt = at(limb, seconds);
      const to: IAutoMovieVector3 = stances[where.index]!.holds[limb].point;
      if (where.u >= 1) return to;
      const from: IAutoMovieVector3 =
        where.index === 0 ? handEntry[side] : stances[where.index - 1]!.holds[limb].point;
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.lerp(from, to, where.u),
        AutoMovieEngineVector3.scale(out, clear * Math.sin(Math.PI * where.u)),
      );
    }

    // The body at a second: the root behind the grip plane at the feet's
    // height, lowered where a planted leg runs short, each limb on its goal.
    function posture(
      seconds: number,
      resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
    ): IAutoMovieMotionHumanPosture {
      const s: number = settle(seconds);
      const placements: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> = {
        left: foot("left", seconds),
        right: foot("right", seconds),
      };
      const rise: number =
        (placements.left.ankle.y + placements.right.ankle.y) / 2 - body.measure.ankleHeight;
      const target: IAutoMovieVector3 = { ...along, y: rise };
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(entry.root, target, s);
      const turned: number = entry.yaw + s * wrap(yaw - entry.yaw);
      const base: IAutoMovieMotionHumanPosture = { ...entry, root, yaw: turned, pitch: 0, roll: 0 };
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const side of ["left", "right"] as const) {
        const planted: boolean = at(`${side}Foot`, seconds).u >= 1;
        limbs[`${side}Leg`] = goals[side](base, placements[side], planted);
      }
      const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipJoints(
        body,
        root,
        humanPostureHeading(base),
        base.joints.hips,
      );
      const drop: number = Math.max(
        0,
        reachDrop(hips.left, placements.left.ankle),
        reachDrop(hips.right, placements.right.ankle),
      );
      const lowered: IAutoMovieMotionHumanPosture = {
        ...base,
        root: { ...root, y: root.y - drop },
        limbs,
      };
      for (const side of ["left", "right"] as const) {
        const where: IAt = at(`${side}Hand`, seconds);
        limbs[`${side}Arm`] = grips[side][where.index]!(side, lowered, grip(side, seconds));
      }
      void resolution;
      return lowered;
    }
    const writer: IAutoMovieMotionHumanPrimitive = {
      channels: ["root", "leftLeg", "rightLeg", "leftArm", "rightArm"],
      reads: ["root", "trunk", "leftLeg", "rightLeg", "leftArm", "rightArm"],
      from: 0,
      to: duration,
      write: (_posture, seconds, _before, resolution) => posture(seconds, resolution),
    };
    return {
      ...composeMotionHumanAction({
        base: HeldBase.still(duration, entry, windows(stances, duration)),
        clock,
        primitives: [writer],
      }),
      defaults: [clearance.use, back.use],
    };
  }
}

/*
 * A limb's place on the stances: the stance it holds or moves to, and its
 * progress into it.
 */
interface IAt {
  index: number;
  u: number;
}

/*
 * Each limb's contact windows: from the instant its hold is reached until it
 * leaves it for the next.
 */
function windows(
  stances: readonly hangBraced.IStance[],
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  const out: IAutoMovieMotionHumanContactWindow[] = [];
  for (const limb of LIMBS) {
    let from: number = 0;
    stances.forEach((stance: hangBraced.IStance, i: number): void => {
      const next: hangBraced.IStance | undefined = stances[i + 1];
      if (next !== undefined && same(stance.holds[limb], next.holds[limb])) return;
      const reached: number =
        i === 0 ? (stance.holds[limb].floor ? 0 : stance.seconds) : from;
      const leaves: number = next === undefined ? duration : stance.seconds;
      out.push({
        part: limb,
        kind: limb.endsWith("Hand") ? "grip" : "plant",
        support: stance.holds[limb].support,
        from: Math.min(1, reached / duration),
        to: Math.min(1, leaves / duration),
      });
      from = next === undefined ? duration : next.seconds;
    });
  }
  return out;
}

/*
 * Whether two holds are one place.
 */
function same(a: hangBraced.IHold, b: hangBraced.IHold): boolean {
  return AutoMovieEngineVector3.distance(a.point, b.point) < 1e-6 && a.floor === b.floor;
}

/*
 * The mean of points.
 */
function mean(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(
    points.reduce(
      (sum: IAutoMovieVector3, p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(sum, p),
      { x: 0, y: 0, z: 0 },
    ),
    1 / points.length,
  );
}

/*
 * A direction made level and unit.
 */
function level(v: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize({ x: v.x, y: 0, z: v.z });
}

/*
 * Degrees wrapped to (-180, 180].
 */
function wrap(degrees: number): number {
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}

/*
 * The braced limbs.
 */
const LIMBS: readonly hangBraced.Limb[] = [
  "leftHand",
  "rightHand",
  "leftFoot",
  "rightFoot",
];
