import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSurface,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { standingLegs } from "../../compose/locomotion/standingLegs";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { carryHumanPosture } from "../../posture/internal/carryHumanPosture";
import { prepareGlideSlope } from "./prepareGlideSlope";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";

/*
 * One continuous bilateral glide for ice and snow. An authored arc travels in a
 * level or inclined plane and the two ankles travel with that frame. The loaded
 * stance lowers and the trunk leans into the turn. The speed profile, crouch
 * and lean are provisional staging choices. Instrumented short-track curves
 * distinguish phase durations and blade loads, while ski turn measurements
 * distinguish load transfer and skidding. The current law represents only a
 * bilateral arc and longitudinal deceleration.
 * https://doi.org/10.1080/14763141.2018.1441898
 * https://doi.org/10.1371/journal.pone.0176975
 */
export namespace HumanSurfaceGlide {
  /*
   * Fraction of the action used to reach nominal speed from the entry
   * (provisional staging, as the speed profile is).
   */
  export const ACQUIRE: number = 0.2;

  /*
   * Fraction of the action used to decelerate when a stop is requested
   * (provisional staging, as the speed profile is).
   */
  export const BRAKE: number = 0.35;

  /*
   * Authored duration and speed of the glide, with an optional stop.
   */
  export type IClockInput = Pick<
    IAutoMovieMotionHumanSurface.ISnowGlideParams,
    "duration" | "speed" | "stop"
  >;

  /*
   * The admitted clock and its preparation for an entering speed.
   */
  export interface IClock {
    /*
     * The action's end, seconds from its start.
     */
    end: number;

    /*
     * Nominal speed, metres per second.
     */
    speed: number;

    /*
     * Time used to acquire nominal speed, seconds.
     */
    acquire: number;

    /*
     * Final braking span, seconds. Zero without a stop.
     */
    braking: number;

    /*
     * Prepare the clock's integrated distance from the entering speed.
     */
    prepare(enteredSpeed: number): ITrajectory;
  }

  /*
   * The phase-conditioned speed integral.
   */
  export interface ITrajectory {
    /*
     * Total travel, metres, used to set the arc curvature.
     */
    travel: number;

    /*
     * Current displacement and phase shares on the glide's duration.
     */
    sample(t: number): ISample;
  }

  /*
   * Distance and shape weights at one action second.
   */
  export interface ISample {
    /*
     * Integrated displacement, metres.
     */
    distance: number;

    /*
     * Progress through the acquisition, held at its ends.
     */
    acquired: number;

    /*
     * Progress through braking, held at its ends.
     */
    braked: number;
  }

  /*
   * Admit and prepare the analytic clock before placing either foot.
   */
  export function clock(params: IClockInput): IClock {
    const end: number = AutoMovieMotionHumanRefusal.Bound.above(
      "duration",
      params.duration,
      0,
      "s",
    );
    const speed: number = AutoMovieMotionHumanRefusal.Bound.above("speed", params.speed, 0, "m/s");
    const acquire: number = end * ACQUIRE;
    const braking: number = params.stop === true ? end * BRAKE : 0;
    const brakeStart: number = end - braking;
    const brakeSpeed: number = speed * braking;
    return {
      end,
      speed,
      acquire,
      braking,
      prepare: (enteredSpeed: number): ITrajectory => {
        const gain: number = speed - enteredSpeed;
        return {
          travel: speed * (end - braking / 2) + ((enteredSpeed - speed) * acquire) / 2,
          sample: (t: number): ISample => {
            const held: number = Math.min(end, Math.max(0, t));
            const acquired: number = Math.min(1, held / acquire);
            const braked: number =
              braking === 0
                ? 0
                : Math.min(1, Math.max(0, (held - brakeStart) / braking));
            const distance: number =
              enteredSpeed * held +
              gain *
                (acquire * rampIntegral(acquired) + Math.max(0, held - acquire)) -
              brakeSpeed * rampIntegral(braked);
            return { distance, acquired, braked };
          },
        };
      },
    };
  }

  /*
   * Plan a straight glide or one arc on the plane of the entered stance; a
   * descent bears its skis on the slope the scene names (`slope`).
   * Parameter context: The entered stance, body and authored speed and arc.
   * Returns: The bearing windows, speed events and pure posture query.
   * For a non-standing entry, missing ground support, a
   * grade with no slope named, infeasible arc radius or parameters outside
   * the authored bounds.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISnowGlideParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, entry, params }: typeof context = context;
    const motionClock: IClock = clock(params);
    const { end, speed, braking } = motionClock;
    const turn: number = AutoMovieMotionHumanRefusal.Bound.within(
      "turn",
      params.turn ?? 0,
      -180,
      180,
      "deg",
    );
    const grade: number = AutoMovieMotionHumanRefusal.Bound.within(
      "grade",
      params.grade ?? 0,
      -20,
      20,
      "deg",
    );
    // A descent glides on the slope the scene declares: the skis bear on
    // its surface, and with no slope under them a grade would carry the
    // body below the level ground it stands on.
    const slope: string | undefined = params.slope;
    if (grade !== 0 && slope === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "slope",
        value: grade,
        feasible: null,
        reason: `a ${grade} degree descent glides on a slope, and no slope is named under the skis`,
        fix: "name the scene's slope the skis glide on, or glide on level snow",
      });
    if (
      entry.base.kind !== "standing" ||
      SIDES.some(
        (side: AutoMovieHumanSide): boolean =>
          !entry.supports.some(
            (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
              support.part === `${side}Foot` &&
              (support.support.kind === "ground" ||
                (slope !== undefined &&
                  support.support.kind === "prop" &&
                  support.support.subject === slope)) &&
              (support.kind === "plant" ||
                support.kind === "pivot" ||
                support.kind === "bear"),
          ),
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: entry.base.kind,
        feasible: { kind: "alternatives", values: ["standing"] },
        reason: "a bilateral glide begins on two surface-bearing feet",
        fix: "enter from standing on two feet or continue a bilateral glide",
      });

    const start: IAutoMovieMotionHumanPosture = entry.posture;
    const ankle: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: entry.feet.left.ankle,
      right: entry.feet.right.ankle,
    };
    const desired: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.fromAxisAngle(UP, start.yaw),
      AutoMovieEngineQuaternion.fromAxisAngle(RIGHT, grade),
    );
    const deck: prepareGlideSlope.ISlope | undefined =
      slope === undefined
        ? undefined
        : prepareGlideSlope(context, slope, desired);
    const origin: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.lerp(ankle.left, ankle.right, 0.5),
      rotation: deck?.rotation ?? desired,
    };
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      origin.rotation,
    );
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      origin.rotation,
      FORWARD,
    );
    const enteredSpeed: number = Math.max(
      0,
      AutoMovieEngineVector3.dot(entry.velocity.linear, forward),
    );
    const trajectory: ITrajectory = motionClock.prepare(enteredSpeed);
    const curvature: number =
      (turn * AutoMovieEngineQuaternion.DEG2RAD) / trajectory.travel;
    const offsets: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {
      left: humanFootOffset(body, "left", "sole"),
      right: humanFootOffset(body, "right", "sole"),
    };
    function contact(side: AutoMovieHumanSide): IAutoMovieVector3 {
      return deck === undefined
        ? ankle[side]
        : deck.enter(
            AutoMovieEngineVector3.add(
              ankle[side],
              AutoMovieEngineQuaternion.rotateVector(
                entry.feet[side].rotation,
                offsets[side],
              ),
            ),
          );
    }
    function foot(side: AutoMovieHumanSide): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(contact(side), origin.position),
      );
    }
    const local: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: foot("left"),
      right: foot("right"),
    };
    if (
      SIDES.some(
        (side: AutoMovieHumanSide): boolean =>
          1 - curvature * local[side].x <= 0,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "turn",
        value: turn,
        feasible: null,
        reason: "the glide arc must turn outside both skate or ski paths",
        fix: "use a gentler turn, a longer duration or a higher travel speed",
      });
    if (deck !== undefined)
      for (const side of SIDES)
        deck.travel(origin.position, local[side], trajectory.travel, curvature);

    function tangent(side: AutoMovieHumanSide): IAutoMovieQuaternion {
      return AutoMovieEngineQuaternion.fromAxisAngle(
        UP,
        Math.atan2(curvature * local[side].z, 1 - curvature * local[side].x) /
          AutoMovieEngineQuaternion.DEG2RAD,
      );
    }
    const toe: Record<AutoMovieHumanSide, IAutoMovieQuaternion> = {
      left: tangent("left"),
      right: tangent("right"),
    };
    const knees: IAutoMovieMotionHumanPosture["limbs"] = standingLegs(
      body,
      start.root,
      start.yaw,
      ankle,
      0,
    );
    const contacts: IAutoMovieMotionHumanContactWindow[] = SIDES.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}Foot`,
        kind: "bear",
        from: 0,
        to: 1,
        support:
          slope === undefined
            ? { kind: "ground" }
            : {
                kind: "prop",
                subject: slope,
                point: deck!.point,
                carries: false,
              },
      }),
    );
    if (braking > 0 && grade === 0)
      for (const contact of [...contacts])
        contacts.push({ ...contact, kind: "plant", from: 1 });
    const turnLean: number = Math.min(
      7,
      Math.max(-7, speed * speed * curvature * 3),
    );
    const crouch: number = 0.09 * (body.measure.thigh + body.measure.shank);
    return {
      duration: end,
      events: [
        { name: "glide", share: ACQUIRE },
        ...(braking === 0
          ? []
          : [
              { name: "brake", share: 1 - BRAKE },
              { name: "stop", share: 1 },
            ]),
      ],
      contacts,
      physicalWindow: null,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const { distance, acquired, braked } = trajectory.sample(t);
        const angle: number = distance * curvature;
        const half: number = angle / 2;
        const chord: number =
          half === 0 ? distance : (distance * Math.sin(half)) / half;
        const frame: IAutoMovieRigidTransform = {
          position: AutoMovieEngineVector3.add(
            origin.position,
            AutoMovieEngineQuaternion.rotateVector(origin.rotation, {
              x: chord * Math.sin(half),
              y: 0,
              z: chord * Math.cos(half),
            }),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            origin.rotation,
            AutoMovieEngineQuaternion.fromAxisAngle(
              UP,
              angle / AutoMovieEngineQuaternion.DEG2RAD,
            ),
          ),
        };
        const set: number =
          AutoMovieEngineMotionSampling.minimumJerkShare(acquired);
        const finish: number =
          AutoMovieEngineMotionSampling.minimumJerkShare(braked);
        const drop: number = crouch * set * (1 - finish);
        const carried: IAutoMovieMotionHumanPosture = carryHumanPosture(
          start,
          origin,
          {
            ...frame,
            position: AutoMovieEngineVector3.add(frame.position, {
              x: 0,
              y: -drop,
              z: 0,
            }),
          },
        );
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...carried.limbs,
        };
        const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          frame.rotation,
          inverse,
        );
        for (const side of SIDES) {
          const part: PlanPart = `${side}Leg`;
          const knee: IAutoMovieHumanLimbGoal = knees[part]!;
          const before: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.multiply(
              delta,
              entry.feet[side].rotation,
            );
          const rotation: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.slerp(
              before,
              AutoMovieEngineQuaternion.multiply(frame.rotation, toe[side]),
              set,
            );
          const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, local[side]),
          );
          limbs[part] = {
            ...knee,
            point:
              deck === undefined
                ? contact
                : AutoMovieEngineVector3.subtract(
                    contact,
                    AutoMovieEngineQuaternion.rotateVector(
                      rotation,
                      offsets[side],
                    ),
                  ),
            bend: AutoMovieEngineVector3.add(
              frame.position,
              AutoMovieEngineQuaternion.rotateVector(
                delta,
                AutoMovieEngineVector3.subtract(knee.bend, origin.position),
              ),
            ),
            rotation,
          };
        }
        return {
          ...carried,
          pitch: carried.pitch + 7 * set * (1 - finish),
          roll: carried.roll - turnLean * set * (1 - finish),
          limbs,
        };
      },
    };
  }
}

/*
 * Fixed traversal order of the two independently fitted feet.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * Up and right of the tangent-plane frame before it is turned to the entry.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Right of the tangent-plane frame before it is turned to the entry.
 */
const RIGHT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
/*
 * Forward of the tangent-plane frame before it is turned to the entry.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * Integral on [0, u] of the cubic speed ramp with zero endpoint slopes.
 */
function rampIntegral(u: number): number {
  return u * u * u * (1 - u / 2);
}

/*
 * The alternatives of `PlanPart`'s site.
 */
type PlanPart = "leftLeg" | "rightLeg";
