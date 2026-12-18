import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { HUMAN_FOOT_ROTATION_PITCH } from "../../foot-support/HUMAN_FOOT_ROTATION_PITCH";
import { prepareHumanToeGrounded } from "../../foot-support/prepareHumanToeGrounded";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import type { IJumpPushPhase } from "../../jump/IJumpPushPhase";
import { JUMP_JOINTS_SHOULDER_PER_ELBOW } from "../../jump/JUMP_JOINTS_SHOULDER_PER_ELBOW";
import { STAND_ELBOW } from "../../jump/STAND_ELBOW";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { prepareJumpPath } from "../../jump/prepareJumpPath";
import { prepareJumpPushArms } from "../../jump/prepareJumpPushArms";
import { prepareHumanLegReader } from "../../limb-swivel/prepareHumanLegReader";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { SIDES } from "../../reference-frames/SIDES";
import { humanBeneathPosed } from "../../reference-frames/humanBeneathPosed";
import { ZERO } from "../../reference-frames/ZERO";
import type { IFlightTakeoffPlan } from "./IFlightTakeoffPlan";
import { admitFlightLandLegs } from "./admitFlightLandLegs";
import { planFlightTakeoff } from "./planFlightTakeoff";

/**
 * Push off both feet from `start` and leave the support at `time`, on the plan
 * {@link planFlightTakeoff} reads from the entered stance, the same release
 * `measureFlightTakeoffRelease` gives the flight's clock.
 *
 * The root lowers into the crouch and propels to the release along the push's
 * quintic Hermite paths (AutoMovie eb9a001c, compose/airborne), lowering from
 * rest and leaving at the launch velocity. Over the propulsion each heel rises
 * about its ball on a minimum-jerk weight while the ball stays on the support
 * (Perry and Burnfield, Gait Analysis, 2nd ed., terminal stance, the forefoot
 * rocker), the toes keeping their tips on the support
 * ({@link prepareHumanToeGrounded}), and the legs
 * reach the moving ankles exactly. The arms swing up with the push unless
 * `arms` is false or a hand holds something. The feet plant until the
 * lowest instant and pivot on their balls until they leave; the body holds
 * its released pose to the clock's end as a base the flight reads.
 *
 * @param path The takeoff's axis in the authoring tree, for refusals.
 */
export function prepareFlightTakeoff<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanFlight.ITakeoff<Instant>,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const window = readHumanValidation(context, () => ({
    start: phases.time(props.start),
    time: phases.time(props.time),
    ...(props.lowest === undefined ? {} : { lowest: phases.time(props.lowest) }),
  }));
  if (!window.success) return window;
  const planned: ReturnType<typeof planFlightTakeoff> = planFlightTakeoff(
    context,
    props,
    window.value,
    path,
  );
  if (!planned.success) return withContactWarnings(planned, window);
  const plan: IFlightTakeoffPlan = planned.value;
  const { body } = context;
  const { entry, release, down, descent, propulsion, heel, feet } = plan;
  const { start, time: end } = window.value;
  const bottom: number = start + descent;

  const lower: (t: number) => IAutoMovieVector3 = prepareJumpPath(
    entry.root,
    ZERO,
    down,
    ZERO,
    descent,
  );
  const push: (t: number) => IAutoMovieVector3 = prepareJumpPath(
    down,
    ZERO,
    release.position,
    release.velocity,
    propulsion,
  );
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const swinging: readonly AutoMovieHumanSide[] = props.arms === false
    ? []
    : SIDES.filter((side): boolean => context.entry.holds[side] === undefined);
  const arms: ReturnType<typeof prepareJumpPushArms> = prepareJumpPushArms({
    entry: context.entry,
  });
  const legs: Record<AutoMovieHumanSide, (posture: IAutoMovieMotionHumanPosture, weight: number) => {
    readonly goal: IAutoMovieHumanLimbGoal;
    readonly toes: readonly [number, number, number];
  }> = { left: leg("left"), right: leg("right") };

  const read = (time: number): IAutoMovieMotionHumanPosture => {
    const t: number = Math.min(end, Math.max(start, time));
    const pushing: boolean = t >= bottom;
    const weight: number = pushing ? share((t - bottom) / propulsion) : 0;
    const root: IAutoMovieVector3 = pushing ? push(t - bottom) : lower(t - start);
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...entry.joints };
    const phase: IJumpPushPhase = {
      time: t - start,
      root,
      ratio: weight,
      // The push starts from a still stance (`admitFlightTakeoffEntry`), so no
      // entered rate is carried into the swing.
      carry: 0,
      yaw: entry.yaw,
      pelvis: entry.joints.hips ?? [0, 0, 0],
    };
    for (const side of swinging) {
      const arm: number = arms[side].arm(phase);
      const [, abduction = 0, twist = 0] = entry.joints[`${side}UpperArm`] ?? [];
      const [, carrying = 0, turning = 0] = entry.joints[`${side}LowerArm`] ?? [];
      joints[`${side}UpperArm`] = [arm, abduction, twist];
      joints[`${side}LowerArm`] = [
        STAND_ELBOW + arm / JUMP_JOINTS_SHOULDER_PER_ELBOW + arms[side].elbow(phase),
        carrying,
        turning,
      ];
    }
    const posture: IAutoMovieMotionHumanPosture = { ...entry, root, joints };
    // A read past the release, as the action's limb seeding samples its whole
    // span, holds no foot on the support the body has left.
    if (time > end) return { ...posture, limbs: {} };
    const left = legs.left(posture, weight);
    const right = legs.right(posture, weight);
    return {
      ...posture,
      joints: weight === 0
        ? joints
        : { ...joints, leftToes: left.toes, rightToes: right.toes },
      limbs: { leftLeg: left.goal, rightLeg: right.goal },
    };
  };
  const admitted: ReturnType<typeof admitFlightLandLegs> = admitFlightLandLegs(
    context,
    read,
    { times: [start, bottom, end], sides: SIDES, ground: release.lowest.y },
  );
  if (!admitted.success) return withContactWarnings(admitted, window, planned);

  const name: string = `flightTakeoff:${start}:${end}`;
  const channels: IAutoMovieMotionHumanPreparedPosture["channels"] = [
    "root",
    "leftLeg",
    "rightLeg",
    ...swinging.map((side) => `${side}Arm` as const),
  ];
  // The body the push does not drive holds its entered display, the trunk,
  // head, hands and any still arm, as an entered base does (`prepareEnteredPose`)
  // but bearing nothing, so the flight leaves from the pose that was shown.
  const entered: IAutoMovieMotionHumanPosture = humanBeneathPosed(
    context.entry.pose,
    context.entry.posture,
  );
  const held: IAutoMovieMotionHumanPreparedPosture[] = [];
  const still: IAutoMovieMotionHumanPreparedPosture["channels"] = HUMAN_CHANNEL_ORDER
    .filter((channel) => !channels.includes(channel));
  if (still.length > 0)
    held.push({
      type: "posture",
      name: `${name}:entered`,
      slot: 0,
      start: 0,
      end: phases.end,
      over: false,
      channels: still,
      driven: still,
      read: (): IAutoMovieMotionHumanPosture => entered,
    });
  if (start > 0)
    held.push({
      type: "posture",
      name: `${name}:stance`,
      slot: 0,
      start: 0,
      end: start,
      over: false,
      channels,
      driven: channels,
      read: (): IAutoMovieMotionHumanPosture => entered,
    });
  const carry: IAutoMovieMotionHumanPreparedPosture[] = [];
  if (end < phases.end) {
    // The released pose, joints resolved and no foot held, stays as a base
    // from the half-open join, so the flight reads its leaving posture here.
    const leaving: IAutoMovieMotionHumanPosture = read(end);
    const shown: IAutoMoviePose = prepareResolveHumanPosture(body)(leaving).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...leaving.joints };
    for (const joint of shown.joints)
      joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    const released: IAutoMovieMotionHumanPosture = { ...leaving, joints, limbs: {} };
    carry.push({
      type: "posture",
      name: `${name}:released`,
      slot: 0,
      start: end,
      end: phases.end,
      over: false,
      channels,
      driven: channels,
      read: (): IAutoMovieMotionHumanPosture => released,
    });
  }
  return withContactWarnings({
    success: true,
    value: prepareHumanPart({
      tracks: [
        ...held,
        {
          type: "posture",
          name,
          slot: 0,
          start,
          end,
          over: true,
          channels,
          driven: channels,
          read,
        },
        { type: "goals", of: name, slot: 0, start, end },
        ...carry,
      ],
      contacts: SIDES.flatMap((side): IAutoMovieMotionHumanContactWindow[] => [
        {
          part: `${side}Foot`,
          kind: "plant",
          start: start / phases.end,
          end: bottom / phases.end,
          support: plan.supports[side],
        },
        {
          part: `${side}Foot`,
          kind: "pivot",
          socket: "ball",
          start: bottom / phases.end,
          end: end / phases.end,
          support: plan.supports[side],
        },
      ]),
      events: [{ name: "takeoff", time: end }],
      ends: { kind: "airborne" },
    }),
  }, window, planned);

  /** A pushing leg: its heel rising about the ball, which stays put. */
  function leg(side: AutoMovieHumanSide): (
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
  ) => { readonly goal: IAutoMovieHumanLimbGoal; readonly toes: readonly [number, number, number] } {
    const flat = feet[side];
    const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
    const contact: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      flat.ankle,
      AutoMovieCoreQuaternion.rotateVector(flat.rotation, ball),
    );
    const [flexion = 0, abduction = 0, twist = 0] = entry.joints[`${side}Toes`] ?? [];
    const reader: ReturnType<typeof prepareHumanLegReader> = prepareHumanLegReader(
      body,
      side,
      flat.rotation,
      true,
    );
    const grounded: ReturnType<typeof prepareHumanToeGrounded> = prepareHumanToeGrounded(
      body,
      side,
    );
    return (posture, weight) => {
      const pitch: number = heel * weight;
      const rotation: IAutoMovieQuaternion = weight === 0
        ? flat.rotation
        : AutoMovieCoreQuaternion.multiply(flat.rotation, HUMAN_FOOT_ROTATION_PITCH(pitch));
      const ankle: IAutoMovieVector3 = weight === 0
        ? flat.ankle
        : AutoMovieCoreVector3.subtract(
            contact,
            AutoMovieCoreQuaternion.rotateVector(rotation, ball),
          );
      return {
        goal: { ...reader(posture, ankle, rotation, true), contact: ball, reach: "exact" },
        toes: [
          weight === 0
            ? flexion
            : grounded(rotation, ankle, release.lowest.y, flexion + pitch),
          abduction,
          twist,
        ],
      };
    };
  }
}
