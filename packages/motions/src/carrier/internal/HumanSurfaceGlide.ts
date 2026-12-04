import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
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

import { prepareStandingLegs } from "../../internal/foot-support/prepareStandingLegs";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareCarryHumanPosture } from "../../posture/internal/prepareCarryHumanPosture";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareGlideSlope } from "./prepareGlideSlope";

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
    const speed: number = AutoMovieMotionHumanRefusal.Bound.above(
      "speed",
      params.speed,
      0,
      "m/s",
    );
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
    const bears = (part: "leftFoot" | "rightFoot"): boolean =>
      entry.supports.some(
        (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          support.part === part &&
          (support.support.kind === "ground" ||
            (slope !== undefined &&
              support.support.kind === "prop" &&
              support.support.subject === slope)) &&
          (support.kind === "plant" ||
            support.kind === "pivot" ||
            support.kind === "bear"),
      );
    if (
      entry.base.kind !== "standing" ||
      !bears("leftFoot") ||
      !bears("rightFoot")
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
    const yawed: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    const desired: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      yawed(start.yaw),
      AutoMovieEngineQuaternion.prepareAxisAngle(RIGHT)(grade),
    );
    const deck: prepareGlideSlope.ISlope | undefined =
      slope === undefined
        ? undefined
        : prepareGlideSlope(context, slope, desired);
    const origin: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.prepareLerp(
        entry.feet.left.ankle,
        entry.feet.right.ankle,
      )(0.5),
      rotation: deck?.rotation ?? desired,
    };
    const carry: ReturnType<ReturnType<typeof prepareCarryHumanPosture>> =
      prepareCarryHumanPosture(origin)(start);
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
    const leftOffset: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      "left",
      "sole",
    )();
    const rightOffset: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      "right",
      "sole",
    )();
    // A foot's sole in the glide's frame, on the deck when there is one.
    function foot(
      entered: IAutoMovieMotionHumanEntryState.IFoot,
      offset: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      const contact: IAutoMovieVector3 =
        deck === undefined
          ? entered.ankle
          : deck.enter(
              AutoMovieEngineVector3.add(
                entered.ankle,
                AutoMovieEngineQuaternion.rotateVector(
                  entered.rotation,
                  offset,
                ),
              ),
            );
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(contact, origin.position),
      );
    }
    const leftLocal: IAutoMovieVector3 = foot(entry.feet.left, leftOffset);
    const rightLocal: IAutoMovieVector3 = foot(entry.feet.right, rightOffset);
    if (
      [leftLocal, rightLocal].some(
        (local: IAutoMovieVector3): boolean => 1 - curvature * local.x <= 0,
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
    if (deck !== undefined) {
      deck.travel(origin.position, leftLocal, trajectory.travel, curvature);
      deck.travel(origin.position, rightLocal, trajectory.travel, curvature);
    }

    function tangent(local: IAutoMovieVector3): IAutoMovieQuaternion {
      return yawed(
        Math.atan2(curvature * local.z, 1 - curvature * local.x) /
          AutoMovieEngineQuaternion.DEG2RAD,
      );
    }
    const leftToe: IAutoMovieQuaternion = tangent(leftLocal);
    const rightToe: IAutoMovieQuaternion = tangent(rightLocal);
    const knees: IAutoMovieMotionHumanPosture["limbs"] = prepareStandingLegs(
      body,
      0,
    )(start.yaw)(start.root, {
      left: entry.feet.left.ankle,
      right: entry.feet.right.ankle,
    });
    const legs: ILeg[] = [
      {
        limb: "leftLeg",
        knee: knees.leftLeg!,
        entered: entry.feet.left.rotation,
        local: leftLocal,
        toe: leftToe,
        offset: leftOffset,
      },
      {
        limb: "rightLeg",
        knee: knees.rightLeg!,
        entered: entry.feet.right.rotation,
        local: rightLocal,
        toe: rightToe,
        offset: rightOffset,
      },
    ];
    const contacts: IAutoMovieMotionHumanContactWindow[] = (
      ["leftFoot", "rightFoot"] as const
    ).map(
      (part: "leftFoot" | "rightFoot"): IAutoMovieMotionHumanContactWindow => ({
        part,
        kind: "bear",
        start: 0,
        end: 1,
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
        contacts.push({ ...contact, kind: "plant", start: 1 });
    const turnLean: number = Math.min(
      7,
      Math.max(-7, speed * speed * curvature * 3),
    );
    const crouch: number = 0.09 * (body.measure.thigh + body.measure.shank);
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return {
      end: end,
      events: [
        { name: "glide", time: ACQUIRE * end },
        ...(braking === 0
          ? []
          : [
              { name: "brake", time: (1 - BRAKE) * end },
              { name: "stop", time: end },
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
            yawed(angle / AutoMovieEngineQuaternion.DEG2RAD),
          ),
        };
        const set: number = share(acquired);
        const finish: number = share(braked);
        const drop: number = crouch * set * (1 - finish);
        const carried: IAutoMovieMotionHumanPosture = carry({
          ...frame,
          position: AutoMovieEngineVector3.add(frame.position, {
            x: 0,
            y: -drop,
            z: 0,
          }),
        });
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...carried.limbs,
        };
        const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          frame.rotation,
          inverse,
        );
        for (const leg of legs) {
          const knee: IAutoMovieHumanLimbGoal = leg.knee;
          const before: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.multiply(delta, leg.entered);
          const rotation: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.prepareSlerp(
              before,
              AutoMovieEngineQuaternion.multiply(frame.rotation, leg.toe),
            )(set);
          const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, leg.local),
          );
          limbs[leg.limb] = {
            ...knee,
            point:
              deck === undefined
                ? contact
                : AutoMovieEngineVector3.subtract(
                    contact,
                    AutoMovieEngineQuaternion.rotateVector(
                      rotation,
                      leg.offset,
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
 * One foot of the glide: its limb and standing knee goal, the rotation it
 * entered with, its sole in the glide's frame with the tangent it turns to and
 * the sole's offset from the ankle.
 */
interface ILeg {
  limb: "leftLeg" | "rightLeg";
  knee: IAutoMovieHumanLimbGoal;
  entered: IAutoMovieQuaternion;
  local: IAutoMovieVector3;
  toe: IAutoMovieQuaternion;
  offset: IAutoMovieVector3;
}
