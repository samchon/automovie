import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStandUpright,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFrameFixedPoint } from "../../posture/internal/prepareHumanFrameFixedPoint";
import { JUMP_CARRY } from "./JUMP_CARRY";
import { JUMP_PIVOTING } from "./JUMP_PIVOTING";
import { jumpPath } from "./jumpPath";
import { jumpPushArms } from "./jumpPushArms";
import { jumpPushPassing } from "./jumpPushPassing";
import { jumpPushRocker } from "./jumpPushRocker";
import { prepareJumpPushEnd } from "./prepareJumpPushEnd";

export namespace jumpPush {
  /*
   * Build a jump's push-off.
   * Parameter props: What it is built from.
   * Returns: Its paths.
   */
  export function prepareJumpPush(props: IJumpPushProps): IJumpPushPush {
    const {
      body,
      entry,
      takeoff,
      reaching,
      support,
      supportHeading,
      supportPitch,
      heel,
      ball,
      upright,
      heading,
      tuck,
      rootAt,
      knee,
    }: IJumpPushProps = props;
    const P: number = props.push;
    const left: boolean = takeoff === "left";
    const free: IAutoMovieMotionHumanEntryState["feet"]["left"] =
      reaching === "left" ? entry.feet.left : entry.feet.right;
    const bearing: IAutoMovieMotionHumanEntryState["feet"]["left"] = left
      ? entry.feet.left
      : entry.feet.right;
    const stride: IAutoMovieVector3 = free.velocity;
    const spin: IAutoMovieVector3 = free.spin;
    const spinRate: number = Math.hypot(spin.x, spin.y, spin.z);
    // A spin below a nanoradian per second has no axis to normalize.
    const spinAxis: IAutoMovieVector3 | undefined =
      spinRate < 1e-9
        ? undefined
        : {
            x: spin.x / spinRate,
            y: spin.y / spinRate,
            z: spin.z / spinRate,
          };
    const reachingTurn: IAutoMovieQuaternion = HumanFootRotation(heading, 0);
    const reachingRotation: (u: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(free.rotation, reachingTurn);
    const spinTurn: ((angleDeg: number) => IAutoMovieQuaternion) | undefined =
      spinAxis === undefined
        ? undefined
        : AutoMovieEngineQuaternion.prepareAxisAngle(spinAxis);
    const reachingPoint: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareHumanFrameFixedPoint(heading, tuck);
    // The reaching foot's velocity and spin are one rigid motion, carried for
    // no longer than brings a sole point to the floor: a point `h` above it
    // coming down at `v` affords `h / (PEAK v)` seconds. A point descending
    // slower than 1 cm/s is one the foot was turning about, and is passed.
    let reachingCarry: number = P;
    for (const point of ["heel", "ball"] as const) {
      const arm: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        free.rotation,
        prepareHumanFootOffset(body, reaching, point)(),
      );
      const falling: number = -(stride.y + spin.z * arm.x - spin.x * arm.z);
      if (falling > JUMP_PIVOTING)
        reachingCarry = Math.min(
          reachingCarry,
          Math.max(0, free.ankle.y + arm.y) /
            (AutoMovieEngineMotionSampling.carriedRatePeak() * falling),
        );
    }
    // The reaching ankle's entry acceleration fades over the same carry, so
    // the leg continues what the root's carried acceleration asks of it.
    const surge: IAutoMovieVector3 = free.acceleration;
    const carry: number = reachingCarry;
    const carried: boolean = carry > JUMP_CARRY;
    // The take-off foot's pitch rate about its lateral axis, degrees per
    // second, positive lifting the toes.
    const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      support.rotation,
      {
        x: 1,
        y: 0,
        z: 0,
      },
    );
    const roll: IAutoMovieVector3 = bearing.spin;
    const rolling: number =
      (-(roll.x * lateral.x + roll.y * lateral.y + roll.z * lateral.z) * 180) /
      Math.PI;
    // The pelvis joint through the push, from the entry's own angles and
    // their rates to the upright ones. The hip joints hang from the pelvis,
    // so a pelvis listed and turned by a stride puts the take-off hip
    // millimetres from where an upright one has it, and the heel's rule would
    // read a leg the entry does not show.
    const level: readonly [number, number, number] = upright.joints.hips ?? [
      0, 0, 0,
    ];
    const listed: readonly [number, number, number] =
      entry.posture.joints.hips ?? level;
    const listing: readonly [number, number, number] = entry.velocity.joints[
      AutoMovieEngineBoneIndex.hips
    ] ?? [0, 0, 0];
    const pelvisDelta: readonly [number, number, number] = [
      level[0] - listed[0],
      level[1] - listed[1],
      level[2] - listed[2],
    ];
    const fromYaw: number = entry.posture.yaw;
    const yawDelta: number = heading - fromYaw;
    const turning: number = (entry.velocity.angular.y * 180) / Math.PI;
    const minimumJerk: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const pushRate: (t: number) => number =
      AutoMovieEngineMotionSampling.prepareCarriedRate(P);
    const carriedRate: (t: number) => number =
      AutoMovieEngineMotionSampling.prepareCarriedRate(carry);
    const carriedAcceleration: (t: number) => number =
      AutoMovieEngineMotionSampling.prepareCarriedAcceleration(carry);
    const sample: IJumpPushPush["sample"] = (t: number): IJumpPushPhase => {
      const ratio: number = minimumJerk.share(t / P);
      // What an entry rate adds to a push-off path that starts at rest: the
      // rate times this term, whose slope is one at the cut.
      const k: number = pushRate(t);
      return {
        time: t,
        root: rootAt(t),
        ratio,
        carry: k,
        yaw: t >= P ? heading : fromYaw + yawDelta * ratio + turning * k,
        pelvis:
          t >= P
            ? level
            : [
                listed[0] + pelvisDelta[0] * ratio + listing[0] * k,
                listed[1] + pelvisDelta[1] * ratio + listing[1] * k,
                listed[2] + pelvisDelta[2] * ratio + listing[2] * k,
              ],
      };
    };
    // The push's end, where its heel-rise rule is read once: a posture read
    // holds the push at its end (`prepareJumpPushPosture`), so its root there
    // is the path's at `P`.
    const ended: Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs"> =
      prepareJumpPushEnd(props)(rootAt(P));
    const arms: jumpPushArms.IJumpPushArmsArms = jumpPushArms.prepareJumpPushArms(
      { entry },
    );

    const {
      lowered,
      heelAt,
      ballAt,
      heelContact,
      ballContact,
      pitchAt,
    }: jumpPushRocker.IJumpPushRockerRocker = jumpPushRocker.prepareJumpPushRocker(
      {
        body,
        takeoff,
        heel,
        ball,
        supportHeading,
        supportPitch,
        P,
        rolling,
        sample,
        CARRY: JUMP_CARRY,
      },
    );

    const passing: jumpPushPassing.JumpPushPassingPassing = jumpPushPassing.prepareJumpPushPassing(
      {
        body,
        heading,
        reaching,
        support,
        from: free.ankle,
      },
    );
    const withdrawn: (
      b: IAutoMovieVector3,
      ratio: number,
    ) => IAutoMovieVector3 = jumpPath.prepareJumpPathLerp(free.ankle);
    const plantedKnee: (root: IAutoMovieVector3) => IAutoMovieVector3 = knee(
      takeoff,
      supportHeading,
    );
    const reachingKnee: (root: IAutoMovieVector3) => IAutoMovieVector3 = knee(
      reaching,
      heading,
    );

    return {
      sample,
      left: arms.left,
      right: arms.right,
      write: (
        phase: IJumpPushPhase,
      ): Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs"> => {
        const t: number = phase.time;
        const root: IAutoMovieVector3 = phase.root;
        if (t >= P)
          return { joints: { ...ended.joints }, limbs: { ...ended.limbs } };
        // Push-off: the take-off foot rolls over its ball; the reaching leg withdraws under the body.
        // From the entry's own pitch and pitch rate, so a foot rolling on
        // its heel or its ball keeps rolling.
        const pitch: number = pitchAt(phase);
        const heeled: boolean = t < lowered;
        const foot: IAutoMovieMotionHumanFoot.IPlacement = heeled
          ? heelAt!(pitch)
          : ballAt(pitch);
        const planted: IAutoMovieHumanLimbGoal = {
          point: foot.ankle,
          rotation: foot.rotation,
          bend: plantedKnee(root),
          planted: true,
          // The point the foot turns about is the one that stays on the floor.
          contact: { ...(heeled ? heelContact! : ballContact) },
        };
        // The reaching foot leaves at once on a minimum-jerk path, carrying
        // the velocity and the spin it was entered with.
        const ratio: number = phase.ratio;
        const k: number = carried
          ? carry === P
            ? phase.carry
            : carriedRate(t)
          : 0;
        const b: number = carried
          ? carriedAcceleration(t)
          : 0;
        const into: IAutoMovieVector3 = reachingPoint(root);
        const path: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          withdrawn(into, ratio),
          passing(into, ratio),
        );
        const turned: IAutoMovieQuaternion = reachingRotation(ratio);
        const reached: IAutoMovieHumanLimbGoal = {
          point: {
            x: path.x + stride.x * k + surge.x * b,
            y: path.y + stride.y * k + surge.y * b,
            z: path.z + stride.z * k + surge.z * b,
          },
          rotation:
            spinTurn === undefined
              ? turned
              : AutoMovieEngineQuaternion.normalize(
                  AutoMovieEngineQuaternion.multiply(
                    spinTurn((spinRate * k * 180) / Math.PI),
                    turned,
                  ),
                ),
          bend: reachingKnee(root),
        };
        return left
          ? {
              joints: { hips: phase.pelvis, leftToes: [-pitch, 0, 0] },
              limbs: { leftLeg: planted, rightLeg: reached },
            }
          : {
              joints: { hips: phase.pelvis, rightToes: [-pitch, 0, 0] },
              limbs: { rightLeg: planted, leftLeg: reached },
            };
      },
    };
  }

  /*
   * A jump's push-off, from the entry exactly: the pelvis and the heading from
   * the entry's own angles and rates to the jump's, the take-off foot laid flat
   * about its heel if it was on its heel rocker and then risen about its toes'
   * joint by the rule a walking stance rises by, and the reaching leg withdrawn
   * under the body carrying the velocity, spin and acceleration it was entered
   * with, each rate for no longer than its room affords (`jump` states the law).
   */

  /*
   * The heel rise the push asks of the take-off foot about its ball, degrees
   * (provisional); the ankle's reach rule may steepen it.
   */
  export const JUMP_PUSH_HEEL: number = 40;

  /*
   * What the push-off is built from.
   */
  export interface IJumpPushProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The fixed entry snapshot supplying this push's initial values and rates.
     */
    entry: IAutoMovieMotionHumanEntryState;

    /*
     * The foot that pushes off.
     */
    takeoff: AutoMovieHumanSide;

    /*
     * The foot that leaves at once.
     */
    reaching: AutoMovieHumanSide;

    /*
     * The take-off foot as entered.
     */
    support: IAutoMovieMotionHumanFoot.IPlacement;

    /*
     * The take-off foot's heading, degrees.
     */
    supportHeading: number;

    /*
     * The take-off foot's pitch as entered, degrees; positive with the toes up.
     */
    supportPitch: number;

    /*
     * The take-off foot's heel, world metres.
     */
    heel: IAutoMovieVector3;

    /*
     * The take-off foot's toes' joint once flat, world metres.
     */
    ball: IAutoMovieVector3;

    /*
     * The upright stand the pelvis comes to.
     */
    upright: IAutoMovieMotionHumanStandUpright.IAlignment;

    /*
     * The jump's heading, degrees.
     */
    heading: number;

    /*
     * The push-off's seconds.
     */
    push: number;

    /*
     * Where the reaching ankle is drawn to in the body's frame, metres.
     */
    tuck: IAutoMovieVector3;

    /*
     * The raw push Hermite root at local seconds, held at its endpoints.
     */
    rootAt: (t: number) => IAutoMovieVector3;

    /*
     * The knee's bend point for a side and a heading, read at a root.
     */
    knee: (
      side: AutoMovieHumanSide,
      yaw: number,
    ) => (root: IAutoMovieVector3) => IAutoMovieVector3;
  }

  /*
   * The push-off's paths.
   */
  export interface IJumpPushPush {
    /*
     * Read one unlowered phase sample at the push's own time.
     */
    sample: (t: number) => IJumpPushPhase;

    /*
     * The left arm's readers.
     */
    left: jumpPushArms.IJumpPushArmsArm;

    /*
     * The right arm's readers.
     */
    right: jumpPushArms.IJumpPushArmsArm;

    /*
     * The pelvis, both legs and toes at a push sample.
     */
    write: (
      phase: IJumpPushPhase,
    ) => Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs">;
  }

  /*
   * One raw push instant shared by its arm, pelvis, rocker and posture writers.
   */
  export interface IJumpPushPhase {
    /*
     * Seconds since the push's start.
     */
    time: number;

    /*
     * The original unlowered Hermite root, world metres.
     */
    root: IAutoMovieVector3;

    /*
     * The existing minimum-jerk ratio at this time, unitless.
     */
    ratio: number;

    /*
     * The existing carried entry-rate coefficient, seconds per unit rate.
     */
    carry: number;

    /*
     * The entered heading continued toward the jump heading, degrees.
     */
    yaw: number;

    /*
     * The entered pelvis continued toward upright, clinical degrees.
     */
    pelvis: readonly [number, number, number];
  }

  /*
   * The hip a planted leg stands from at an asked pitch: the push's own hip,
   * lowered along gravity as the posture's lowering lowers it to reach that
   * pitch's ankle (`lowerHumanPosture`, the planted leg's least knee bend
   * `HUMAN_POSTURE_KNEE`). The heel rule is a stance's, and read at an
   * unlowered hip beyond the leg's reach it has no lean to read: a gate that
   * kept the asked pitch there and the rule's pitch within reach switched
   * between the two where the hip crossed the reach, a 5 degree step of the
   * long jump's take-off foot 0.09 s into its push. Read at the hip the leg
   * stands from, the asked ankle is always within reach and the rule is
   * continuous through the push.
   * Parameter short: The lowering one leg asks of the root at the least knee bend
   * (`prepareHumanPostureShort`).
   * Returns: The reader of the hip the leg stands from, world metres, at the
   * push's unlowered take-off hip joint and the take-off ankle at the asked
   * pitch, world metres; undefined for an ankle horizontally beyond the leg's
   * reach, which no lowering helps.
   */
  export function prepareJumpPushStanding(
    short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
  ): (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
  ) => IAutoMovieVector3 | undefined {
    return (
      hip: IAutoMovieVector3,
      ankle: IAutoMovieVector3,
    ): IAutoMovieVector3 | undefined => {
      const drop: number = short(hip, ankle);
      if (drop === -Infinity) return undefined;
      return drop > 0 ? { ...hip, y: hip.y - drop } : hip;
    };
  }
}
