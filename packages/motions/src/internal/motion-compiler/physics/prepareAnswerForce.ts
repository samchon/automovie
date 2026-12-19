import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysicalBalanceTypes,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { prepareHumanArmSwing } from "../../arm-trajectory/swing/prepareHumanArmSwing";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { preparePelvisReachHeight } from "../../foot-support/preparePelvisReachHeight";
import { prepareReadHumanStanceObservation } from "../../foot-support/prepareReadHumanStanceObservation";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHipJoints } from "../../rider-placement/equestrian/prepareHipJoints";
import { WALK_NATIVE_SWING_LIFT } from "../../walk-foot-contacts/WALK_NATIVE_SWING_LIFT";
import { prepareWalkFootSwing } from "../../walk-foot-contacts/prepareWalkFootSwing";
import { prepareWalkFootStance } from "../../walk-foot-contacts/prepareWalkFootStance";
import { humanFootHeading } from "../../foot-support/humanFootHeading";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { WALK_STEP_FOOT_PUSH } from "../../locomotion/WALK_STEP_FOOT_PUSH";
import { prepareWalkLegAnkleRange } from "../../locomotion/prepareWalkLegAnkleRange";
import { humanFootHeadingPitch } from "../../foot-support/humanFootHeadingPitch";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { WALK_REACH_FADE } from "../../locomotion/WALK_REACH_FADE";
import { prepareWalkFootTakeoff } from "../../walk-foot-contacts/prepareWalkFootTakeoff";
import { judgeAnswerForce } from "./judgeAnswerForce";
import type { IAnswerForceSwing } from "./IAnswerForceSwing";
import { measureAnswerForce } from "./measureAnswerForce";
import { readAnswerPush } from "./readAnswerPush";

/**
 * Answer a push on two planted feet: sway over them, or step under the centre
 * of mass and stand again.
 *
 * The response is IHMC's push recovery laid in closed form from the state just
 * after the push (`measureAnswerForce`), read at every second as its span
 * gives it, as `AutoMovieCorePhysicalSpanPose.preparePose` places a body on it:
 * off the legs the body moves level with the response's centre of mass, and
 * each leg reaches its foot's place at the foot's own attitude. A stepping
 * foot swings as a gait's foot does from the span's lift-off footprint to its
 * landing (`prepareWalkFootSwing`), so it leaves the floor before it travels
 * and lands after it stops, its unloaded ankle within range; hanging arms are
 * let out where a stepping thigh would meet them. Everything rides the
 * posture beneath, read at each second.
 *
 * A stepped answer publishes `tipped` halfway through its first swing and
 * `caught` at its first landing.
 *
 * @param context The performer and the parts beneath the answer.
 * @param phases The clock that names the answer's instants.
 * @param props The window, the outcome and the push.
 * @param path The operation's address, for the findings.
 * @returns The answer, or a finding on the push, the outcome or the window.
 */
export function prepareAnswerForce<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanForce.IRespond<Instant>,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if (!(0 <= start && start < end && end <= phases.end))
    return refuseHumanMotion(
      {
        kind: "parameter",
        performer: context.subject,
        axis: `${path}.props.end`,
        value: [start, end],
        reason: "the answer starts and ends in this order inside the action",
        fix: "give increasing instants inside the action",
      },
      context.offset + start,
    );
  const landing: ReturnType<typeof readAnswerPush> = readAnswerPush(
    context,
    props,
    start,
    end,
    path,
  );
  if (!landing.success) return landing;
  // The answer starts where its push lands.
  const at: number = landing.value.time;
  const stance: ReturnType<typeof prepareReadHumanStanceObservation> =
    prepareReadHumanStanceObservation(context, phases.end);
  const met: ReturnType<typeof stance> = stance(at);
  if (!met.success) return met;
  const pushed: IAutoMovieMotionHumanPosture = met.value;
  const measured: ReturnType<typeof measureAnswerForce> = measureAnswerForce(
    context,
    landing.value.impulse === undefined
      ? props
      : { ...props, impulse: landing.value.impulse },
    met.value,
    at,
    path,
  );
  if (!measured.success) return withContactWarnings(measured, met);
  const judged: ReturnType<typeof judgeAnswerForce> = judgeAnswerForce(
    context,
    props,
    measured.value,
    path,
  );
  if (!judged.success) return withContactWarnings(judged, met, measured);
  const { span, center, ankles } = measured.value;
  const settled: number = at + judged.value.seconds;
  if (settled > end)
    return withContactWarnings(
      refuseHumanMotion(
        {
          kind: "parameter",
          performer: context.subject,
          axis: `${path}.props.end`,
          value: end - at,
          feasible: {
            kind: "range",
            minimum: judged.value.seconds,
            maximum: null,
            unit: "s",
          },
          reason: `the body settles ${judged.value.seconds.toFixed(3)} s after the push, after the answer ends`,
          fix: "give the answer the time its recovery takes",
        },
        context.offset + end,
      ),
      met,
      measured,
    );
  const warnings: IAutoMovieMotionError[] = [
    ...(met.warnings ?? []),
    ...(measured.warnings ?? []),
  ];
  // The posture beneath must be readable wherever the answer changes.
  const checks: number[] = [
    at,
    ...span.branches
      .map((b: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch): number => b.time)
      .filter((t: number): boolean => t > at && t < end),
    end,
  ];
  for (const t of checks) {
    const read: ReturnType<typeof stance> = stance(t);
    if (!read.success) return withContactWarnings(read, { warnings });
    warnings.push(...(read.warnings ?? []));
  }

  const swings: readonly IAnswerForceSwing[] = judged.value.swings;
  const reachHeight: ReturnType<typeof preparePelvisReachHeight> =
    preparePelvisReachHeight(context.body);
  const hipsAt: ReturnType<typeof prepareHipJoints> = prepareHipJoints(
    context.body,
  );
  const rest: IAutoMovieVector3 = context.body.rest[AutoMovieCoreBoneIndex.hips]!;
  /** The foot's rotation as the push meets it, which its steps keep. */
  const footRotation = (side: AutoMovieHumanSide): IAutoMovieQuaternion =>
    pushed.limbs[`${side}Leg`]?.rotation ?? context.entry.feet[side].rotation;
  /** The ankle over the span's footprint of a foot at a second. */
  const footprint = (side: AutoMovieHumanSide, t: number): IAutoMovieVector3 => {
    const foot: IAutoMovieVector3 =
      span.sample(t).feet[`${side}Foot`] ?? ankles[side];
    return { x: foot.x, y: ankles[side].y, z: foot.z };
  };
  /** The hips' lowering under a near-straight leg over two ankles. */
  const excess = (
    root: IAutoMovieVector3,
    yaw: number,
    legs: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ): number => {
    const hips: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      root,
      AutoMovieCoreQuaternion.rotateVector(humanFrameTurn(yaw), rest),
    );
    return hips.y - reachHeight(hips, yaw, legs);
  };
  /** What the stance the push met already lowers its hips by. */
  const rested: number = excess(pushed.root, pushed.yaw, {
    left: pushed.limbs.leftLeg?.point,
    right: pushed.limbs.rightLeg?.point,
  });
  /** A leg's hip joint over the span's flat footprints at a second. */
  const hipOver = (side: AutoMovieHumanSide, t: number): IAutoMovieVector3 => {
    const sample = span.sample(t);
    const legs: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
    for (const leg of SIDES) {
      const goal: IAutoMovieHumanLimbGoal | undefined =
        pushed.limbs[`${leg}Leg`];
      if (goal !== undefined)
        legs[leg] = AutoMovieCoreVector3.add(
          goal.point,
          AutoMovieCoreVector3.subtract(footprint(leg, t), ankles[leg]),
        );
    }
    const root: IAutoMovieVector3 = {
      x: pushed.root.x + sample.center.x - center.x,
      y: pushed.root.y,
      z: pushed.root.z + sample.center.z - center.z,
    };
    root.y -= Math.max(0, excess(root, pushed.yaw, legs) - rested);
    return hipsAt(root, humanPostureHeading(pushed), pushed.joints.hips)[side];
  };
  // A stepping foot lands as a gait's foot does on the span's footprints
  // (`prepareWalkFootStance`): a step forward strikes on its heel and one
  // backward on its ball, as far toes-down as its unloaded ankle needs, each
  // rolled flat by its rocker, the stance taking the gait's 60 % of the
  // cycle to the swing's 40 % (Perry and Burnfield), so its rockers' shares
  // are of 1.5 swings. It leaves flat: the push gives it no terminal stance
  // to roll in. Between its stances it swings as a gait's foot does
  // (`prepareWalkFootSwing`): the sole's lowest point holds its place until
  // the lift clears the floor's contact height, and the foot comes to rest
  // over its landing before it sets down. The unloaded ankle keeps its range
  // under the live hip as a walking swing's does.
  const stances: Partial<
    Record<AutoMovieHumanSide, (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot>
  > = {};
  const stepped: IAnswerForceStep[] = [];
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  for (const side of SIDES) {
    const own: readonly IAnswerForceSwing[] = swings.filter(
      (s: IAnswerForceSwing): boolean => s.bone === `${side}Foot`,
    );
    if (own.length === 0) continue;
    const rotation: IAutoMovieQuaternion = footRotation(side);
    const heading: number = humanFootHeading(rotation);
    const forward: IAutoMovieVector3 = humanFrameForward(heading);
    const typical: number =
      (STANCE_SHARE / (1 - STANCE_SHARE)) * (own[0]!.land - own[0]!.lift);
    const stand: ReturnType<typeof prepareWalkFootStance> =
      prepareWalkFootStance(context.body, side);
    const opening: IAutoMovieMotionHumanWalkFoot.IFoot = {
      placement: { ankle: ankles[side], rotation },
      toes: 0,
    };
    const ranged: ReturnType<ReturnType<typeof prepareWalkLegAnkleRange>> =
      prepareWalkLegAnkleRange(context.body)(heading);
    const lowest: ReturnType<typeof prepareWalkFootTakeoff> =
      prepareWalkFootTakeoff(context.body, side);
    const offsets: Record<
      IAutoMovieMotionHumanFoot.Socket,
      ReturnType<typeof prepareHumanFootOffset>
    > = {
      heel: prepareHumanFootOffset(context.body, side, "heel"),
      ball: prepareHumanFootOffset(context.body, side, "ball"),
      toe: prepareHumanFootOffset(context.body, side, "toe"),
    };
    const landed: ((t: number) => IAutoMovieMotionHumanWalkFoot.IFoot)[] =
      own.map((swing: IAnswerForceSwing, i: number) => {
        const from: IAutoMovieVector3 = footprint(side, swing.lift);
        const to: IAutoMovieVector3 = footprint(side, swing.land);
        const backward: boolean =
          (to.x - from.x) * forward.x + (to.z - from.z) * forward.z < 0;
        // A backward step lands on its ball only as far toes-down as its
        // unloaded ankle needs under the hip it lands beneath, so the sole
        // the span stood the capture point in comes down at once.
        const pitch: number = backward
          ? Math.min(
              0,
              humanFootHeadingPitch(
                ranged(
                  hipOver(side, swing.land),
                  to,
                  rotation,
                ),
              ).pitch,
            )
          : -WALK_STEP_FOOT_PUSH;
        return stand(
          { ankle: to, rotation },
          heading,
          swing.land,
          own[i + 1]?.lift ?? Infinity,
          pitch,
          typical,
          0,
          backward,
        );
      });
    const standing = (t: number): IAutoMovieMotionHumanWalkFoot.IFoot => {
      let at: IAutoMovieMotionHumanWalkFoot.IFoot = opening;
      own.forEach((swing: IAnswerForceSwing, i: number): void => {
        if (swing.land <= t) at = landed[i]!(t);
      });
      return at;
    };
    stances[side] = standing;
    own.forEach((swing: IAnswerForceSwing, i: number): void => {
      const from: IAutoMovieMotionHumanWalkFoot.IFoot =
        i === 0 ? opening : landed[i - 1]!(swing.lift);
      const to: IAutoMovieMotionHumanWalkFoot.IFoot = landed[i]!(swing.land);
      const departure = offsets[lowest({ ...from.placement, toes: from.toes }).socket];
      const arrival = offsets[lowest({ ...to.placement, toes: to.toes }).socket];
      stepped.push({
        ...swing,
        side,
        path: prepareWalkFootSwing(context.body, side, {
          from: { ...from.placement, toes: from.toes },
          velocity: { x: 0, y: 0, z: 0 },
          to: { ...to.placement, toes: to.toes },
          end: swing.land - swing.lift,
          lift: WALK_NATIVE_SWING_LIFT,
          settles: true,
        }),
        // As a walking swing keeps its ankle in range
        // (`prepareHumanWalkFootTracks`): the foot turns toward the unloaded
        // ankle's range, fading in and out over the swing's ends, and the
        // ankle moves so the sole's lowest point keeps the swing's path.
        range: (swung, u, hip) => {
          const { ankle, rotation } = swung.placement;
          const limited: IAutoMovieQuaternion = ranged(hip, ankle, rotation);
          if (limited === rotation) return swung.placement;
          const turned: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareSlerp(
            rotation,
            limited,
          )(share(Math.min(u, 1 - u) / WALK_REACH_FADE));
          const local: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
            departure(swung.toes),
            arrival(swung.toes),
          )(share(u));
          const correction: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
            AutoMovieCoreQuaternion.rotateVector(rotation, local),
            AutoMovieCoreQuaternion.rotateVector(turned, local),
          );
          return {
            rotation: turned,
            ankle: AutoMovieCoreVector3.add(ankle, {
              ...correction,
              y:
                lowest({ ankle, rotation, toes: swung.toes }).point.y -
                lowest({ ankle, rotation: turned, toes: swung.toes }).point.y,
            }),
          };
        },
      });
    });
  }
  const free: AutoMovieHumanSide[] = SIDES.filter(
    (side: AutoMovieHumanSide): boolean =>
      context.entry.holds[side] === undefined &&
      pushed.limbs[`${side}Arm`] === undefined,
  );
  // A hanging arm is let out at the shoulder where a stepping thigh would
  // pass into it, as a quiet stance's free arms are (`prepareStandPart`).
  const clear: ReturnType<typeof prepareHumanArmSwing> | undefined =
    free.length === 0 ? undefined : prepareHumanArmSwing(context.body, free);
  /** Write a foot's toes, within their range. */
  function toes(
    joints: IAutoMovieMotionHumanPosture["joints"],
    side: AutoMovieHumanSide,
    flexion: number,
  ): void {
    const bone = `${side}Toes` as const;
    joints[bone] = [
      context.body.projection.values(bone, flexion, 0, 0).flexion ?? 0,
      0,
      0,
    ];
  }
  /** The posture at an action second. */
  function posture(t: number): IAutoMovieMotionHumanPosture {
    // Every second the answer changes was read above; between them a read
    // that fails falls back to the stance the push met, in any order.
    const read: ReturnType<typeof stance> = stance(t);
    const beneath: IAutoMovieMotionHumanPosture = read.success
      ? read.value
      : pushed;
    const sample: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanSample =
      span.sample(Math.max(at, t));
    const shift: IAutoMovieVector3 = {
      x: sample.center.x - center.x,
      y: 0,
      z: sample.center.z - center.z,
    };
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...beneath.limbs };
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...beneath.joints };
    const swinging: Partial<Record<AutoMovieHumanSide, IAnswerForceStep>> = {};
    for (const side of SIDES) {
      const limb = `${side}Leg` as const;
      const goal: IAutoMovieHumanLimbGoal | undefined = beneath.limbs[limb];
      if (goal === undefined) continue;
      const step: IAnswerForceStep | undefined = stepped.find(
        (s: IAnswerForceStep): boolean =>
          s.side === side && s.lift < t && t < s.land,
      );
      if (step !== undefined) swinging[side] = step;
      const standing = stances[side];
      // The foot where its stance or its swing has it; a foot that never
      // steps stays on the span's footprint as the stance beneath has it.
      const walked: IAutoMovieMotionHumanWalkFoot.IFoot | undefined =
        step !== undefined
          ? step.path((t - step.lift) / (step.land - step.lift))
          : standing?.(t);
      if (walked !== undefined) toes(joints, side, walked.toes);
      const foot: IAutoMovieVector3 =
        walked?.placement.ankle ?? {
          ...(sample.feet[`${side}Foot`] ?? ankles[side]),
          y: ankles[side].y,
        };
      // The stance beneath may hold its ankle off the ankle the push met.
      limbs[limb] = {
        ...goal,
        point: AutoMovieCoreVector3.add(
          goal.point,
          AutoMovieCoreVector3.subtract(foot, ankles[side]),
        ),
        ...(walked === undefined ? {} : { rotation: walked.placement.rotation }),
        bend: AutoMovieCoreVector3.add(goal.bend, shift),
        planted: step === undefined,
      };
    }
    // The hips lower by what the splayed stance asks of a near-straight leg
    // beyond what the stance the push met already asked of it.
    const root: IAutoMovieVector3 = AutoMovieCoreVector3.add(beneath.root, shift);
    const lowered: number = Math.max(
      0,
      excess(root, beneath.yaw, {
        left: limbs.leftLeg?.point,
        right: limbs.rightLeg?.point,
      }) - rested,
    );
    const placed: IAutoMovieMotionHumanPosture = {
      ...beneath,
      root: { ...root, y: root.y - lowered },
      limbs,
      joints,
    };
    for (const side of SIDES) {
      const step: IAnswerForceStep | undefined = swinging[side];
      const goal: IAutoMovieHumanLimbGoal | undefined = limbs[`${side}Leg`];
      if (step === undefined || goal === undefined) continue;
      const u: number = (t - step.lift) / (step.land - step.lift);
      const swung: IAutoMovieMotionHumanWalkFoot.IFoot = step.path(u);
      const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        goal.point,
        swung.placement.ankle,
      );
      const foot: IAutoMovieMotionHumanFoot.IPlacement = step.range(
        swung,
        u,
        hipsAt(placed.root, humanPostureHeading(placed), placed.joints.hips)[
          side
        ],
      );
      limbs[`${side}Leg`] = {
        ...goal,
        point: AutoMovieCoreVector3.add(foot.ankle, offset),
        rotation: foot.rotation,
      };
    }
    return clear === undefined ? placed : clear(placed);
  }

  const duration: number = phases.end;
  const contacts: IAutoMovieMotionHumanContactWindow[] = SIDES.flatMap(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] => {
      const windows: IAutoMovieMotionHumanContactWindow[] = [];
      // The feet bear from the action's start: the answer states all that
      // bears the body, so the base's own plants give way to these.
      let from: number = 0;
      for (const swing of swings.filter(
        (s: IAnswerForceSwing): boolean => s.bone === `${side}Foot`,
      )) {
        windows.push(plant(side, from, swing.lift));
        from = swing.land;
      }
      windows.push(plant(side, from, duration));
      return windows;
    },
  );
  return {
    success: true,
    ...(warnings.length === 0 ? {} : { warnings }),
    value: {
      ...prepareHumanPlan(
        {
          end: duration,
          posture,
          events: judged.value.events.map((event) => ({
            ...event,
            time: event.time + at,
          })),
          contacts,
          defaults: measured.value.defaults,
        },
        {
          name: `answer:${path}`,
          channels: [
            ...CHANNELS,
            ...free.map((side: AutoMovieHumanSide) => `${side}Arm` as const),
          ],
          start,
          end,
        },
      ),
      bears: true,
    },
  };

  function plant(
    side: AutoMovieHumanSide,
    from: number,
    to: number,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part: side === "left" ? "leftFoot" : "rightFoot",
      kind: "plant",
      start: from / duration,
      end: to / duration,
      support: { kind: "ground" },
    };
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const CHANNELS = ["root", "leftLeg", "rightLeg"] as const;

/**
 * A walking stride's share in stance: 60 % of the cycle (Perry and
 * Burnfield), as `WALK_FOOT_STANCE_PUSH_SHARE` reads it.
 */
const STANCE_SHARE: number = 0.6;

/** A step's swing, prepared once. */
interface IAnswerForceStep extends IAnswerForceSwing {
  /** The stepping foot. */
  side: AutoMovieHumanSide;

  /** The foot along its swing, by the swing's share. */
  path: ReturnType<typeof prepareWalkFootSwing>;

  /** The foot kept within the unloaded ankle's range under a hip. */
  range: (
    swung: IAutoMovieMotionHumanWalkFoot.IFoot,
    u: number,
    hip: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanFoot.IPlacement;
}
