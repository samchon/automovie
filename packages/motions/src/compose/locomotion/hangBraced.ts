import { humanBaseStill } from "../internal/humanBaseStill";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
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
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

import { prepareHumanLegArc } from "../internal/humanLegArc";
import { prepareHumanLegPlacement } from "../internal/prepareHumanLegPlacement";
import { prepareHangHands } from "./hangHands";
import { prepareHumanFootAt } from "../../posture/internal/prepareHumanFootAt";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/*
 * A body braced on a rigid frame by both hands and both feet (a fixed ladder,
 * monkey bars, a climbing wall's big holds), planned in closed form: the
 * private solver behind `AutoMovieMotionHumanBase.hang` with `braced`.
 *
 * Every stance holds each hand on a grip point and each foot on a foothold
 * (a rung's crown, or the floor it still stands on). Between two stances only
 * the limbs whose holds change move: a foot on its ball-to-ball arc
 * (`prepareHumanLegArc`), a hand on a straight path, each
 * drawn back off the frame along its normal by the defaults key
 * `hang.clearance` at mid-move (`sin(pi u)`), on minimum-jerk progress (Flash
 * and Hogan 1985). The root stays `hang.back` leg lengths behind the frame's
 * grip plane, square to it, and
 * rises with the feet' mean ankle height; it is lowered wherever a planted
 * leg could not reach its foot with the knee `HUMAN_POSTURE_KNEE` bent.
 * Over the first stance's move the root and the heading come from the entry
 * to that place, and the hands from where they hung. Each limb's goal is
 * fitted by the posture's own two-bone closed form, so a key costs no
 * multi-contact search (the ladder law's method before the hang base).
 */

/*
 * One hold of a braced stance.
 */
export interface IHangBracedHold {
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

  kind: "grip" | "bear";

  step: boolean;

  /*
   * The support the contact window names.
   */
  support: IAutoMovieMotionHumanContactWindow["support"];
}

/*
 * One braced stance: its instant and each limb's hold.
 */
export interface IHangBracedStance {
  /*
   * The second since the action's start the stance is reached.
   */
  time: number;

  /*
   * Each limb's hold.
   */
  holds: Readonly<Record<HangBracedLimb, IHangBracedHold>>;
}

/*
 * A braced limb.
 */
export type HangBracedLimb =
  | "leftHand"
  | "rightHand"
  | "leftFoot"
  | "rightFoot";

/*
 * A limb's place on the stances: the stance it holds or moves to, and its
 * progress into it.
 */
interface IAt {
  index: number;
  u: number;
}

/*
 * A limb's move into a stance: when it starts, how long it lasts, and whether
 * its hold changes.
 */
interface ISpan {
  start: number;
  length: number;
  moves: boolean;
}

/*
 * A foot at a second.
 */
interface IPlaced {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  planted: boolean;
}

/*
 * A foot's placement over the stances and its leg's goal.
 */
interface IFoot {
  at: (t: number) => IPlaced;
  goal: ReturnType<typeof prepareHumanLegPlacement>;
}

/*
 * Each limb's contact windows: from the instant its hold is reached until it
 * leaves it for the next.
 */
function windows(
  stances: readonly IHangBracedStance[],
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  function held(
    part: HangBracedLimb,
    holds: readonly IHangBracedHold[],
  ): IAutoMovieMotionHumanContactWindow[] {
    const out: IAutoMovieMotionHumanContactWindow[] = [];
    const first: IHangBracedHold = holds[0]!;
    let reached: number = first.floor && !first.step ? 0 : stances[0]!.time;
    for (let i: number = 0; i < stances.length; ++i) {
      const hold: IHangBracedHold = holds[i]!;
      const next: IHangBracedHold | undefined = holds[i + 1];
      if (next !== undefined && same(hold, next)) continue;
      const leaves: number = next === undefined ? duration : stances[i]!.time;
      out.push({
        part,
        kind: hold.kind === "grip" ? "grip" : "plant",
        support: hold.support,
        start: Math.min(1, reached / duration),
        end: Math.min(1, leaves / duration),
      });
      if (next !== undefined) reached = stances[i + 1]!.time;
    }
    return out;
  }
  return [
    ...held(
      "leftHand",
      stances.map((s: IHangBracedStance) => s.holds.leftHand),
    ),
    ...held(
      "rightHand",
      stances.map((s: IHangBracedStance) => s.holds.rightHand),
    ),
    ...held(
      "leftFoot",
      stances.map((s: IHangBracedStance) => s.holds.leftFoot),
    ),
    ...held(
      "rightFoot",
      stances.map((s: IHangBracedStance) => s.holds.rightFoot),
    ),
  ];
}

/*
 * Whether two holds are one place.
 */
function same(a: IHangBracedHold, b: IHangBracedHold): boolean {
  return (
    !b.step &&
    a.kind === b.kind &&
    a.floor === b.floor &&
    a.support.kind === b.support.kind &&
    (a.support.kind !== "prop" ||
      (b.support.kind === "prop" &&
        a.support.subject === b.support.subject &&
        a.support.point === b.support.point)) &&
    AutoMovieEngineVector3.distance(a.point, b.point) < 1e-6 &&
    AutoMovieEngineVector3.distance(a.normal, b.normal) < 1e-6 &&
    AutoMovieEngineVector3.distance(a.along, b.along) < 1e-6
  );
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
 * Plan a braced hang over the act's clock.
 * Parameter context: The act's context.
 * Parameter clock: The act's clock; the plan lasts its duration.
 * Parameter stances: The stances in order, the last held to the end.
 * Returns: The base plan.
 */
export function planHangBraced(
  context: IAutoMovieMotionHumanActionContext,
  clock: IAutoMovieMotionClock,
  stances: readonly IHangBracedStance[],
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const duration: number = clock.end;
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
  const hands: IHangBracedHold[] = stances.flatMap(
    (stance: IHangBracedStance): IHangBracedHold[] => [
      stance.holds.leftHand,
      stance.holds.rightHand,
    ],
  );
  const centre: IAutoMovieVector3 = mean(
    hands.map((h: IHangBracedHold): IAutoMovieVector3 => h.point),
  );
  const normal: IAutoMovieVector3 = mean(
    hands.map((h: IHangBracedHold): IAutoMovieVector3 => h.normal),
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
  const facing: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw);
  const heading: number = humanFootHeading(facing);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);

  // Where a limb is at a second: its stance index, and its progress when it
  // moves into that stance.
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      stances.length,
      (index: number): number => stances[index]!.time,
    );
  function prepareAt(holds: readonly IHangBracedHold[]): (t: number) => IAt {
    const spans: readonly ISpan[] = stances.map(
      ({ time }: IHangBracedStance, k: number): ISpan => {
        const start: number = k === 0 ? 0 : stances[k - 1]!.time;
        return {
          start,
          length: time - start,
          moves:
            k === 0
              ? !holds[0]!.floor || holds[0]!.step
              : !same(holds[k - 1]!, holds[k]!),
        };
      },
    );
    return (t: number): IAt => {
      const k: number = after(t);
      if (k === stances.length) return { index: stances.length - 1, u: 1 };
      const { start, length, moves }: ISpan = spans[k]!;
      return {
        index: k,
        u:
          !moves || length <= 0
            ? 1
            : share((t - start) / length),
      };
    };
  }

  // Each foot's placement at each stance, and its leg goal reader.
  function prepareFoot(
    side: AutoMovieHumanSide,
    holds: readonly IHangBracedHold[],
    entered: IAutoMovieMotionHumanFoot.IPlacement,
  ): IFoot {
    const ball: (
      at: IAutoMovieVector3,
    ) => IAutoMovieMotionHumanFoot.IPlacement = prepareHumanFootAt(
      body,
      side,
      "ball",
    )(heading, 0);
    const feet: readonly IAutoMovieMotionHumanFoot.IPlacement[] = holds.map(
      (hold: IHangBracedHold): IAutoMovieMotionHumanFoot.IPlacement =>
        hold.floor ? entered : ball(hold.point),
    );
    const arcs: readonly (
      | ((u: number) => IAutoMovieMotionHumanFoot.IPlacement)
      | null
    )[] = feet.map((to, i) =>
      i === 0 ? null : prepareHumanLegArc(feet[i - 1]!, to, clear),
    );
    const goal: ReturnType<typeof prepareHumanLegPlacement> =
      prepareHumanLegPlacement(body, side, facing);
    const at: (t: number) => IAt = prepareAt(holds);
    return {
      goal,
      at: (t: number): IPlaced => {
        const { index, u }: IAt = at(t);
        if (u >= 1 || index === 0)
          return { placement: feet[index]!, planted: u >= 1 };
        const placement: IAutoMovieMotionHumanFoot.IPlacement =
          arcs[index]!(u);
        return {
          placement: {
            ...placement,
            ankle: AutoMovieEngineVector3.add(
              placement.ankle,
              AutoMovieEngineVector3.scale(out, clear * Math.sin(Math.PI * u)),
            ),
          },
          planted: false,
        };
      },
    };
  }
  const leftFoot: IFoot = prepareFoot(
    "left",
    stances.map((s: IHangBracedStance) => s.holds.leftFoot),
    context.entry.feet.left,
  );
  const rightFoot: IFoot = prepareFoot(
    "right",
    stances.map((s: IHangBracedStance) => s.holds.rightFoot),
    context.entry.feet.right,
  );
  const reachDrop: (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
  ) => number = prepareHumanPostureShort(body)(HUMAN_POSTURE_KNEE);
  const gripOn: ReturnType<typeof prepareHangHands> = prepareHangHands(body);

  // The hands leave from where the entry pose holds them.
  const shown: IAutoMovieResolvedBones = preparePoseBones(body)(
    context.entry.pose,
  );
  function prepareHand(
    side: AutoMovieHumanSide,
    holds: readonly IHangBracedHold[],
    entered: IAutoMovieVector3,
  ): (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbGoal {
    const at: (t: number) => IAt = prepareAt(holds);
    const grips: readonly ReturnType<ReturnType<typeof gripOn>>[] = holds.map(
      (hold: IHangBracedHold): ReturnType<ReturnType<typeof gripOn>> =>
        gripOn(hold.normal, hold.along)(side),
    );
    const moves: readonly ((u: number) => IAutoMovieVector3)[] = holds.map(
      (hold: IHangBracedHold, i: number) =>
        AutoMovieEngineVector3.prepareLerp(
          i === 0 ? entered : holds[i - 1]!.point,
          hold.point,
        ),
    );
    return (t, posture) => {
      const { index, u }: IAt = at(t);
      return grips[index]!(
        posture,
        u >= 1
          ? holds[index]!.point
          : AutoMovieEngineVector3.add(
              moves[index]!(u),
              AutoMovieEngineVector3.scale(out, clear * Math.sin(Math.PI * u)),
            ),
      );
    };
  }
  const leftHand: ReturnType<typeof prepareHand> = prepareHand(
    "left",
    stances.map((s: IHangBracedStance) => s.holds.leftHand),
    shown[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
  );
  const rightHand: ReturnType<typeof prepareHand> = prepareHand(
    "right",
    stances.map((s: IHangBracedStance) => s.holds.rightHand),
    shown[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
  );
  const reach: number = stances[0]!.time;
  const settle: (t: number) => number =
    reach <= 0
      ? (): number => 1
      : (t: number): number => share(Math.min(1, t / reach));
  const turn: number = wrap(yaw - entry.yaw);

  // The body at a second: the root behind the grip plane at the feet's
  // height, lowered where a planted leg runs short, each limb on its goal.
  function posture(t: number): IAutoMovieMotionHumanPosture {
    const s: number = settle(t);
    const left: IPlaced = leftFoot.at(t);
    const right: IPlaced = rightFoot.at(t);
    const rise: number =
      (left.placement.ankle.y + right.placement.ankle.y) / 2 -
      body.measure.ankleHeight;
    const target: IAutoMovieVector3 = { ...along, y: rise };
    const root: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      entry.root,
      target,
    )(s);
    const base: IAutoMovieMotionHumanPosture = {
      ...entry,
      root,
      yaw: entry.yaw + s * turn,
      pitch: 0,
      roll: 0,
    };
    const legs: IAutoMovieMotionHumanPosture["limbs"] = {
      leftLeg: leftFoot.goal(base, left.placement, left.planted),
      rightLeg: rightFoot.goal(base, right.placement, right.planted),
    };
    const hips: ReturnType<typeof hipsOf> = hipsOf(
      root,
      humanPostureHeading(base),
      base.joints.hips,
    );
    const drop: number = Math.max(
      0,
      reachDrop(hips.left, left.placement.ankle),
      reachDrop(hips.right, right.placement.ankle),
    );
    const lowered: IAutoMovieMotionHumanPosture = {
      ...base,
      root: { ...root, y: root.y - drop },
      limbs: legs,
    };
    const hung: IAutoMovieMotionHumanPosture = {
      ...lowered,
      limbs: { ...legs, leftArm: leftHand(t, lowered) },
    };
    return {
      ...hung,
      limbs: { ...hung.limbs, rightArm: rightHand(t, hung) },
    };
  }
  // Every second's posture is whole: the entry's trunk and digits with the
  // root and the four limbs placed, so it is the plan's posture outright.
  return {
    ...humanBaseStill(duration, entry, windows(stances, duration)),
    posture,
    defaults: [clearance.use, back.use],
  };
}
