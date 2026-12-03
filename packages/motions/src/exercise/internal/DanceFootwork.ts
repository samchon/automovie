import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionClock } from "../../compose/internal/motionClock";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { prepareHumanFootRelax } from "../../compose/internal/prepareHumanFootRelax";
import { prepareHumanFootSwing } from "../../compose/internal/prepareHumanFootSwing";
import { prepareHumanLegArc } from "../../compose/internal/prepareHumanLegArc";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { prepareHumanToesOnFloorRow } from "../../compose/internal/prepareHumanToesOnFloorRow";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePelvisReachHeight } from "../../posture/internal/preparePelvisReachHeight";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFootRelaxLoad } from "../../compose/internal/prepareHumanFootRelaxLoad";

/*
 * The footwork every keyed dance law shares (tap and ballet, street steps):
 * each foot runs through its keys, dwelling at a key from its arrival to its
 * departure and travelling to the next key between on minimum-jerk progress,
 * lifted by that key's clearance: from one bearing key to another on a half
 * sine of the swing's time, so it lifts before it travels and lands after it
 * stops (`motionHumanFootSwing`), otherwise on that progress (zero
 * clearance slides it along the floor, as a moonwalk's backslide). A bearing
 * dwell is a contact window: a plant, or a pivot when the key turns the foot as
 * it dwells (a pirouette's demi-pointe). The hips are carried by the caller's
 * world path and heading; the root follows them. A whole trajectory composes into a
 * plan (compose).
 */
export namespace DanceFootwork {
  /*
   * How long either side of a brush its strike touches the floor, seconds
   * (provisional).
   */
  export const BRUSH: number = 0.03;

  /*
   * One foot's trajectory: its leg row, its bearing windows and its placement
   * reader.
   */
  export interface IFoot {
    /*
     * The leg row placing the foot.
     */
    primitive: IAutoMovieMotionHumanPrimitive;

    /*
     * The bearing dwells as contact windows.
     */
    contacts: IAutoMovieMotionHumanContactWindow[];

    /*
     * The foot's placement at an action second.
     * Parameter t: Action seconds.
     * Returns: The placement.
     */
    placed(t: number): IAutoMovieMotionHumanFoot.IPlacement;
  }

  /*
   * One foot's trajectory through its keys.
   * Parameter body: The dancer's body.
   * Parameter side: Which foot.
   * Parameter keys: The keys in time order; the first arrives at 0.
   * Parameter duration: The action's seconds.
   * Parameter support: What a bearing foot stands on.
   * Returns: The leg row, the contacts and the placement reader.
   */
  export function foot(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    keys: readonly IAutoMovieMotionHumanDanceFootKey[],
    duration: number,
    support: IAutoMovieMotionHumanContactWindow["support"],
  ): IFoot {
    function dwelt(
      key: IAutoMovieMotionHumanDanceFootKey,
      t: number,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      return key.hold === undefined ? key.place : key.hold(t);
    }
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    // A travel that lands on a bearing place (a step from another, or a
    // gesture closing to the floor) lifts before it travels and lands after
    // it stops; a brush or a gesture grazes the floor in passing, so its
    // rise follows the travel's own share, and a slide keeps to the floor.
    // Each travel between two keys is prepared once, as the keys are known.
    const travels: ((u: number) => IAutoMovieMotionHumanFoot.IPlacement)[] = [];
    for (let i: number = 0; i + 1 < keys.length; i++) {
      const key: IAutoMovieMotionHumanDanceFootKey = keys[i]!;
      const next: IAutoMovieMotionHumanDanceFootKey = keys[i + 1]!;
      const from: IAutoMovieMotionHumanFoot.IPlacement = dwelt(key, key.leave);
      const to: IAutoMovieMotionHumanFoot.IPlacement = dwelt(next, next.time);
      if (next.bears && next.clearance > 0)
        travels.push(
          prepareHumanFootSwing(body, side, from, to, next.clearance),
        );
      else {
        const arc: ReturnType<typeof prepareHumanLegArc> = prepareHumanLegArc(
          from,
          to,
          next.clearance,
        );
        travels.push(
          (u: number): IAutoMovieMotionHumanFoot.IPlacement =>
            arc(share(Math.min(1, Math.max(0, u)))),
        );
      }
    }
    function placedAt(
      i: number,
      t: number,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      const key: IAutoMovieMotionHumanDanceFootKey = keys[i]!;
      if (t <= key.leave || i + 1 >= keys.length)
        return dwelt(key, Math.min(t, key.leave));
      const next: IAutoMovieMotionHumanDanceFootKey = keys[i + 1]!;
      const u: number = (t - key.leave) / Math.max(1e-9, next.time - key.leave);
      return travels[i]!(u);
    }
    const lastOf: (t: number) => number = prepareLast(keys);
    function placed(t: number): IAutoMovieMotionHumanFoot.IPlacement {
      return placedAt(lastOf(t), t);
    }
    // A key holds in `[at, leave)`; the last key's leave ends the whole, which
    // is read at it.
    function holds(i: number, t: number): boolean {
      const key: IAutoMovieMotionHumanDanceFootKey = keys[i]!;
      return key.time <= t && (i + 1 === keys.length ? t <= key.leave : t < key.leave);
    }
    function gesturing(i: number, t: number): boolean {
      const key: IAutoMovieMotionHumanDanceFootKey = keys[i]!;
      return !key.bears && key.hold !== undefined && holds(i, t);
    }
    function standing(i: number, t: number): boolean {
      return keys[i]!.bears && holds(i, t);
    }
    const contacts: IAutoMovieMotionHumanContactWindow[] = [];
    for (const key of keys)
      if (key.bears && key.leave > key.time)
        contacts.push({
          part: `${side}Foot`,
          kind: key.hold === undefined ? "plant" : "pivot",
          start: Math.max(0, key.time / duration),
          end: Math.min(1, key.leave / duration),
          support,
        });
      // A brush touches the floor in passing: a strike, not a plant.
      else if (!key.bears && key.leave === key.time && key.clearance > 0)
        contacts.push({
          part: `${side}Foot`,
          kind: "strike",
          start: Math.max(0, (key.time - BRUSH) / duration),
          end: Math.min(1, (key.time + BRUSH) / duration),
          support,
        });
    // A travel with no clearance keeps the foot on the floor: it slides,
    // bearing as it goes (the moonwalk's backslide, a rise onto the ball).
    for (let i: number = 0; i + 1 < keys.length; i++) {
      const start: number = keys[i]!.leave;
      const next: IAutoMovieMotionHumanDanceFootKey = keys[i + 1]!;
      if (next.clearance === 0 && next.time > start)
        contacts.push({
          part: `${side}Foot`,
          kind: "bear",
          start: Math.max(0, start / duration),
          end: Math.min(1, next.time / duration),
          support,
        });
    }
    // The floor under the feet, read at the first key's ball.
    const floor: number = prepareHumanFootPoint(
      body,
      side,
      "ball",
    )()(keys[0]!.place).y;
    const relax: ReturnType<typeof prepareHumanFootRelax> =
      prepareHumanFootRelax(body, side);
    // The weight each key's foot bears, from its arrival to its departure.
    const loads: ReturnType<typeof prepareHumanFootRelaxLoad>[] = keys.map(
      (
        key: IAutoMovieMotionHumanDanceFootKey,
        i: number,
      ): ReturnType<typeof prepareHumanFootRelaxLoad> =>
        prepareHumanFootRelaxLoad(
          i + 1 < keys.length ? key.leave : Infinity,
          key.time,
        ),
    );
    const leg: IAutoMovieMotionHumanPrimitive = placeHumanLeg({
      body,
      side,
      start: 0,
      end: duration,
      // A foot keeps within the dorsal range of the weight it bears,
      // shedding it before it lifts.
      placement: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanFoot.IPlacement => {
        const i: number = lastOf(t);
        // A gesture the law holds in the air (a retiré at the knee) is its
        // own placement, the foot turned as the law turns it.
        return gesturing(i, t)
          ? placedAt(i, t)
          : relax(posture, placedAt(i, t), standing(i, t) ? loads[i]!(t) : 0);
      },
      planted: (t: number): boolean => standing(lastOf(t), t),
    });
    // A foot risen on its ball at the floor bends its toes back by the heel's
    // lift, so they lie on the floor (as `AutoMovieMotionHumanRise` does).
    return {
      primitive: prepareHumanToesOnFloorRow(
        body,
        side,
        leg,
        (): number => floor,
      ),
      contacts,
      placed,
    };
  }

  /*
   * The carriage row: the hips on the caller's world path and heading, the root
   * back-solved from them, and the caller's joints written over.
   * Parameter body: The dancer's body.
   * Parameter duration: The action's seconds.
   * Parameter hips: The hips' world point at an action second.
   * Parameter yaw: The heading at an action second, degrees.
   * Parameter joints: The joints written at an action second; those of the legs are
   * left to the feet's rows.
   * Parameter hands: The hands' targets at an action second, if the dance places
   * them.
   * Returns: The row.
   */
  export function carry(
    body: IAutoMovieMotionHumanBody,
    duration: number,
    hips: (t: number) => IAutoMovieVector3,
    yaw: (t: number) => number,
    joints: (t: number) => IAutoMovieMotionHumanPosture["joints"],
    hands?: (t: number) => IAutoMovieMotionHumanDanceTrajectory.IHands,
  ): IAutoMovieMotionHumanPrimitive {
    const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
    const goalOf: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanArmTargetGoal>
    > = {
      left: prepareHumanArmTargetGoal(body, "left"),
      right: prepareHumanArmTargetGoal(body, "right"),
    };
    return {
      channels: ["root", "trunk", "head", "leftArm", "rightArm"],
      reads: ["root", "trunk"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const turned: IAutoMovieMotionHumanPosture = {
          ...posture,
          yaw: yaw(t),
          joints: { ...posture.joints, ...above(joints(t)) },
        };
        const placed: IAutoMovieMotionHumanDanceTrajectory.IHands =
          hands === undefined ? {} : hands(t);
        return {
          ...turned,
          limbs: {
            ...turned.limbs,
            ...(placed.left === undefined
              ? {}
              : { leftArm: goalOf.left(placed.left) }),
            ...(placed.right === undefined
              ? {}
              : { rightArm: goalOf.right(placed.right) }),
          },
          root: AutoMovieEngineVector3.subtract(
            hips(t),
            AutoMovieEngineQuaternion.rotateVector(
              humanPostureHeading(turned),
              rest,
            ),
          ),
        };
      },
    };
  }

  /*
   * Compose a keyed dance's trajectory into its plan: both feet's rows and
   * contacts, the carriage row, and the clock of its instants.
   * Parameter body: The dancer's body.
   * Parameter entry: The entry posture, the plan's base.
   * Parameter trajectory: The trajectory.
   * Parameter support: What a bearing foot stands on.
   * Parameter feet: The feet the caller already built from the trajectory's keys
   * and its end under the same support (`foot`); built here when absent.
   * Returns: The plan.
   */
  export function compose(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanPosture,
    trajectory: IAutoMovieMotionHumanDanceTrajectory,
    support: IAutoMovieMotionHumanContactWindow["support"],
    feet?: Readonly<Record<AutoMovieHumanSide, IFoot>>,
  ): IAutoMovieMotionHumanActionPlan {
    const { left, right } = feet ?? prepareFeet(body, trajectory, support);
    return composeMotionHumanAction({
      base: humanBaseStill(trajectory.end, entry, [
        ...left.contacts,
        ...right.contacts,
        ...(trajectory.holds ?? []).map(
          (
            hold: IAutoMovieMotionHumanDanceTrajectory.IHold,
          ): IAutoMovieMotionHumanContactWindow => ({
            part: `${hold.side}Hand`,
            kind: "grip",
            start: hold.start,
            end: hold.end,
            support: { kind: "person", subject: hold.subject, bone: hold.bone },
          }),
        ),
      ]),
      clock: motionClock(trajectory.end, trajectory.instants),
      primitives: [
        carry(
          body,
          trajectory.end,
          trajectory.hips,
          trajectory.yaw,
          trajectory.joints,
          trajectory.hands,
        ),
        left.primitive,
        right.primitive,
      ],
    });
  }

  /** Prepare the same feet for the hips reader and the composed motion. */
  export function prepareFeet(
    body: IAutoMovieMotionHumanBody,
    trajectory: Pick<
      IAutoMovieMotionHumanDanceTrajectory,
      "end" | "left" | "right"
    >,
    support: IAutoMovieMotionHumanContactWindow["support"],
  ): Readonly<Record<AutoMovieHumanSide, IFoot>> {
    return {
      left: foot(body, "left", trajectory.left, trajectory.end, support),
      right: foot(body, "right", trajectory.right, trajectory.end, support),
    };
  }

  /*
   * A trajectory's hips set over its feet: the feet's midpoint on the floor plan at
   * the entry's standing height above the entry's feet, lowered by a crouch,
   * and lowered further where feet a stride apart would leave a leg short of
   * its ankle (`pelvisReachHeight`).
   * Parameter body: The dancer's body.
   * Parameter entry: The entry state.
   * Parameter yaw: The trajectory's heading.
   * Parameter feet: Its prepared foot trajectories.
   * Parameter crouch: How far below standing the hips ride, metres.
   * Returns: The hips path.
   */
  export function over(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanEntryState,
    yaw: IAutoMovieMotionHumanDanceTrajectory["yaw"],
    { left, right }: Readonly<Record<AutoMovieHumanSide, IFoot>>,
    crouch: number,
  ): (t: number) => IAutoMovieVector3 {
    const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      entry.posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(entry.posture),
        body.rest[AutoMovieEngineBoneIndex.hips]!,
      ),
    );
    const height: number =
      hips.y -
      (entry.feet.left.ankle.y + entry.feet.right.ankle.y) / 2 -
      crouch;
    const reach: ReturnType<typeof preparePelvisReachHeight> =
      preparePelvisReachHeight(body);
    return (t: number): IAutoMovieVector3 => {
      const a: IAutoMovieVector3 = left.placed(t).ankle;
      const b: IAutoMovieVector3 = right.placed(t).ankle;
      const floor: number = Math.min(a.y, b.y);
      const asked: IAutoMovieVector3 = {
        x: (a.x + b.x) / 2,
        y: floor + height,
        z: (a.z + b.z) / 2,
      };
      // Feet a stride apart lower the hips until both legs reach.
      return {
        ...asked,
        y: reach(asked, yaw(t), {
          left: a,
          right: b,
        }),
      };
    };
  }

  /*
   * The joints above the hips: the legs are the feet's rows'.
   */
  function above(
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] {
    return Object.fromEntries(
      Object.entries(joints).filter(
        ([bone]: [string, unknown]): boolean => !LEGS.test(bone),
      ),
    );
  }

  /*
   * The bones the leg rows own.
   */
  const LEGS: RegExp = /Leg|Foot|Toes|hips/;

  /*
   * The last key arrived by a second (the first when none has).
   */
  function prepareLast(
    keys: readonly IAutoMovieMotionHumanDanceFootKey[],
  ): (t: number) => number {
    const firstAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        keys.length,
        (i: number): number => keys[i]!.time,
      );
    return (t: number): number => Math.max(0, firstAfter(t) - 1);
  }
}
