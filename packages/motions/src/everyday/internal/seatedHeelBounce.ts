import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSeatedHeelBounce,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { seated } from "./seated";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFootSockets } from "../../posture/internal/humanFootSockets";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/humanFootPivot";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";

/*
 * Repeated seated heel raises, with the moving foot rocking about its ball. Qi
 * et al. (2019, doi:10.1038/s41598-019-43824-0) used unilateral seated heel
 * tapping as one of their lower-limb rhythm tasks. Narayanan et al. (2026,
 * doi:10.1038/s41598-025-33921-8) instructed seated rhythmic foot tapping or
 * bouncing on one leg. Pettit-Mee et al. (2021, doi:10.1002/oby.23173) used
 * heel tapping and knee bouncing at self-selected cadence. The author sets
 * cadence and amplitude. Soucie et al. (2011,
 * doi:10.1111/j.1365-2516.2010.02399.x) measured passive ankle range, which
 * informs the rig range used by the shared fit, rather than a fidget
 * amplitude.
 *
 * Each beat rises and falls on two minimum-jerk halves. Heel travel follows
 * from the body's own ball-to-heel geometry and the authored rotation. The ball
 * stays fixed, the toes counter-rotate to maintain their entry height, and the
 * knee follows the ankle through the existing leg fit. The seat and opposite
 * foot retain their entry contacts. When they share a prop with the moving
 * foot, the whole posture rides that prop.
 */
export namespace seatedHeelBounce {
  /*
   * A sequence of positive heel beats determines its duration in seconds.
   */
  export function beatDuration(beats: number, cadence: number): number {
    if (beats < 1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "count",
        value: beats,
        reason: "a heel bounce consists of a positive whole number of beats",
        fix: "specify one or more whole beats",
      });
    const duration: number = beats / cadence;
    if (cadence <= 0 || duration <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "cadence",
        value: cadence,
        reason: "the cadence must yield a positive duration",
        fix: "specify a positive number of beats per second",
      });
    return duration;
  }

  /*
   * Admit a seated entry with a flat plant on both feet.
   */
  export function admitBase(
    kind: IAutoMovieMotionHumanEntryState["base"]["kind"],
    seat: IAutoMovieMotionHumanEntryState.ISupport | undefined,
    planted: boolean,
  ): asserts seat is IAutoMovieMotionHumanEntryState.ISupport {
    if (kind !== "seated" || seat === undefined || !planted)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: kind,
        reason:
          "heel bouncing requires a seated entry with both soles on the same floor",
        fix: "sit with both feet flat on the floor first",
      });
  }
  /*
   * The action's registry name.
   */
  export const name = "seatedHeelBounce" as const;

  /*
   * A subsequent action can cut at the last heel return.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    rise: [
      { window: { start: "heelDown", end: 1 }, kind: "inertialize", entry: 0 },
    ],
    seatedHeelBounce: [
      { window: { start: "heelDown", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  };

  /*
   * Plan a full number of beats on the seated entry pose.
   * Parameter context: The action's body, entry supports and authored beats.
   * Returns: The plan in action seconds.
   * If timing, entry contacts or peak rotation are
   * infeasible.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSeatedHeelBounce>,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, entry, params } = context;
    const { side, count: beats, cadence, amplitude } = params;
    const duration: number = beatDuration(beats, cadence);

    const part: PlanPart = side === "left" ? "leftFoot" : "rightFoot";
    const toes: PlanToes = side === "left" ? "leftToes" : "rightToes";
    const seat: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      entry.supports.find(
        (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          s.part === "seat" && s.kind === "seat",
      );
    const floor: number = HumanSupportFrame.floor(body, entry);
    const readBones: ReturnType<typeof preparePoseBones> =
      preparePoseBones(body);
    const bones: IAutoMovieResolvedBones = readBones(entry.pose);
    const socketsOf: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootSockets>
    > = {
      left: prepareHumanFootSockets(body, "left"),
      right: prepareHumanFootSockets(body, "right"),
    };
    function flat(foot: AutoMovieHumanSide): boolean {
      return (
        (foot === "left" ? entry.feet.left : entry.feet.right).planted &&
        socketsOf[foot](bones).every(
          (socket: IAutoMovieMotionHumanFoot.ISocket): boolean =>
            Math.abs(socket.point.y - floor) <= HUMAN_FOOT_BEARING,
        )
      );
    }
    admitBase(
      entry.base.kind,
      seat,
      entry.base.kind === "seated" &&
        seat !== undefined &&
        flat("left") &&
        flat("right") &&
        (entry.base.seat === undefined ||
          !seated.high(body, entry.base.seat, floor)),
    );

    const neutral: IAutoMovieMotionHumanPosture = entry.posture;
    const foot: IAutoMovieMotionHumanFoot.IPlacement =
      side === "left" ? entry.feet.left : entry.feet.right;
    const bend: IAutoMovieVector3 = bones[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg
    ]!.worldPosition;
    const ball: IAutoMovieVector3 = prepareHumanFootPoint(
      body,
      side,
      "ball",
    )()(foot);
    const heading: number = humanFootHeading(foot.rotation);
    const pitch: number = humanFootPitch(foot.rotation);
    const roll: number = humanFootRoll(foot.rotation);
    const toeEntry: number =
      entry.pose.joints.find((j): boolean => j.bone === toes)?.flexion ?? 0;
    const toeOffset: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "toe",
    )(toeEntry);
    const mtp: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "mtp",
    )();
    const toeVector: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      toeOffset,
      mtp,
    );
    const toeWorld: IAutoMovieVector3 = prepareHumanFootPoint(
      body,
      side,
      "toe",
    )(toeEntry)(foot);
    const toeY: number = AutoMovieEngineQuaternion.rotateVector(foot.rotation, {
      x: 0,
      y: toeVector.y,
      z: toeVector.z,
    }).y;
    const toeSlope: number = AutoMovieEngineQuaternion.rotateVector(
      foot.rotation,
      {
        x: 0,
        y: toeVector.z,
        z: -toeVector.y,
      },
    ).y;
    const toePhase: number = Math.atan2(toeY, toeSlope);
    const toeRadius: number = Math.hypot(toeY, toeSlope);
    const toeLateral: number = AutoMovieEngineQuaternion.rotateVector(
      foot.rotation,
      {
        x: toeVector.x,
        y: 0,
        z: 0,
      },
    ).y;
    const footContact: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "ball",
    )();
    const jointed: boolean =
      body.surfaces.sockets[side === "left" ? "toeLeft" : "toeRight"].bone ===
      toes;

    /*
     * Rock about the sole's ball and keep the toe at its original height.
     */
    const mtpOf: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
      prepareHumanFootPoint(body, side, "mtp")();
    const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
      prepareHumanFootPivotPlacement(body, side, {
        type: "socket",
        socket: "ball",
      });
    function rock(angle: number): IAutoMovieMotionHumanPosture {
      if (angle === 0) return neutral;
      const placed: IAutoMovieMotionHumanFoot.IPlacement = pivot(
        ball,
        heading,
        pitch - angle,
        toeEntry,
        roll,
      );
      // With the rocker subtracted at the toe joint, its own vector keeps
      // the entry orientation. A second, small turn compensates for the MTP
      // joint dropping by a chord as the foot rocks around the sole.
      const centre: IAutoMovieVector3 = mtpOf(placed);
      const correction: number = jointed
        ? ((Math.asin((toeWorld.y - centre.y - toeLateral) / toeRadius) -
            toePhase) *
            180) /
          Math.PI
        : 0;
      const goal: IAutoMovieHumanLimbGoal = {
        point: placed.ankle,
        rotation: placed.rotation,
        bend,
        planted: true,
        contact: footContact,
      };
      const rocked: readonly [number, number, number] = [
        toeEntry + angle + correction,
        0,
        0,
      ];
      return {
        ...neutral,
        joints:
          side === "left"
            ? { ...neutral.joints, leftToes: rocked }
            : { ...neutral.joints, rightToes: rocked },
        limbs:
          side === "left"
            ? { ...neutral.limbs, leftLeg: goal }
            : { ...neutral.limbs, rightLeg: goal },
      };
    }

    const toeRange = AutoMovieEngineKinematics.getConstraint(
      toes,
      body.skeleton.bones.find((b): boolean => b.bone === toes)?.constraint ??
        null,
    )?.flexion;
    const ankleRange = AutoMovieEngineKinematics.getConstraint(
      part,
      body.skeleton.bones.find((b): boolean => b.bone === part)?.constraint ??
        null,
    )?.flexion;
    const limit: number = Math.max(
      0,
      Math.min(
        (toeRange?.max ?? 0) - toeEntry,
        (ankleRange?.max ?? 0) - (ankleRange?.min ?? 0),
      ),
    );

    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();

    /*
     * Whether the solved rig realizes a rotation and retains the forefoot.
     */
    function fits(angle: number): boolean {
      const posture: IAutoMovieMotionHumanPosture = rock(angle);
      const toeAngle: number = posture.joints[toes]![0];
      if (toeAngle > (toeRange?.max ?? 0)) return false;
      const shown: IAutoMovieResolvedBones = readBones(
        resolve(posture).pose,
      );
      const actual: IAutoMovieResolvedBone =
        shown[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftFoot
            : AutoMovieEngineBoneIndex.rightFoot
        ]!;
      const sockets: IAutoMovieMotionHumanFoot.ISocket[] =
        socketsOf[side](shown);
      return (
        Math.abs(humanFootPitch(actual.worldRotation) - (pitch - angle)) <=
          0.1 &&
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(sockets[1]!.point, ball),
        ) <= HUMAN_FOOT_BEARING &&
        Math.abs(sockets[2]!.point.y - toeWorld.y) <= HUMAN_FOOT_BEARING
      );
    }
    if (amplitude <= 0 || amplitude > limit)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "amplitude",
        value: amplitude,
        feasible: { kind: "range", minimum: 0, maximum: limit, unit: "deg" },
        reason: "the rocker must be positive and stay within the joint range",
        fix: "reduce the heel pitch within the seated joint range",
      });
    // Every beat uses the same rocker. Its midpoint and peak are the two
    // fitted witnesses for travel and maximum joint excursion.
    if (!fits(amplitude / 2) || !fits(amplitude))
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "amplitude",
        value: amplitude,
        reason:
          "the seated leg cannot realize the rocker and preserve the forefoot at its fitted witnesses",
        fix: "use a smaller heel pitch from a flat, seated entry",
      });

    const contacts: IAutoMovieMotionHumanContactWindow[] = entry.supports
      .filter(
        (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          s.part !== "leftFoot" && s.part !== "rightFoot",
      )
      .map(
        (
          s: IAutoMovieMotionHumanEntryState.ISupport,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...s,
          start: 0,
          end: 1,
        }),
      );
    for (const foot of ["leftFoot", "rightFoot"] as const)
      contacts.push({
        part: foot,
        kind: "plant",
        support: HumanSupportFrame.contact(context, foot),
        start: foot === part ? 1 : 0,
        end: 1,
      });
    contacts.push({
      part,
      kind: "pivot",
      support: HumanSupportFrame.contact(context, part),
      start: 0,
      end: 1,
    });
    const support: IAutoMovieMotionHumanContactWindow.ISupport = seat.support;
    const prop: string | undefined =
      support.kind === "prop" &&
      contacts.every(
        (c: IAutoMovieMotionHumanContactWindow): boolean =>
          c.kind === "grip" ||
          (c.support.kind === "prop" && c.support.subject === support.subject),
      )
        ? support.subject
        : undefined;
    const plan: IAutoMovieMotionHumanActionPlan = {
      base: entry.base,
      end: duration,
      events: [
        { name: "heelPeak", ratio: 0.5 / beats },
        { name: "heelDown", ratio: 1 },
      ],
      contacts,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const clamped: number = Math.max(0, Math.min(t, duration));
        const ratio: number = (clamped * cadence) % 1;
        const angle: number =
          clamped === duration
            ? 0
            : amplitude * share(1 - Math.abs(2 * ratio - 1));
        return rock(angle);
      },
    };
    return prop === undefined
      ? plan
      : HumanSupportCarry.on(context, plan, prop);
  }
}

/*
 * The alternatives of `PlanToes`'s site.
 */
type PlanToes = "leftToes" | "rightToes";

/*
 * The alternatives of `PlanPart`'s site.
 */
type PlanPart = "leftFoot" | "rightFoot";
