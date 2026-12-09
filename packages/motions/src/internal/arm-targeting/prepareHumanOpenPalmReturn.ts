import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareClearedHumanArm } from "../arm-clearance/HumanArmClearance";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { frameBones as humanHandFrameBones } from "../hand-placement/human-hand/frameBones";
import { preparePoint as humanHandPreparePoint } from "../hand-placement/human-hand/preparePoint";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanReachTrajectoryArm } from "../reach-placement/prepareHumanReachTrajectoryArm";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/**
 * Fit the open palm once and carry the arm and its fingers on one out-and-back path.
 *
 * The transport uses the displayed entry's angles, including the fingers. The
 * opposite arm stays posed throughout. Clearance keys reuse the shoulder and
 * elbow corrections of HumanArmClearance with the digits at each key's aperture.
 * The return retraces the same keys, so it never carries a flat hand back against
 * the thigh as the arm arrives at its original position.
 *
 * A clasp closes the digits over the first quarter of the first pump cycle
 * (a quarter of the hold without a pump) and opens them over the last. A pump
 * fits the arm again with the palm raised and lowered by its amplitude, and
 * keys the arm between those fits on the sin-squared enveloped sine of
 * `count` cycles over the hold, so it starts and stops at rest.
 */
export function prepareHumanOpenPalmReturn<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  { side, phases, time, holdEnd, frame, clasp }: IAutoMovieMotionHumanReach.IOpenPalmReturn<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const ready: number = phases.time(time);
  const relax: number = phases.time(holdEnd);
  const end: number = phases.end;
  if (ready <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: time,
      value: ready,
      reason: "the open palm has no time to reach its goal",
      fix: "give the offer a positive approach duration",
    });
  if (relax < ready || end <= relax)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: holdEnd,
      value: relax,
      reason: "the open palm needs an ordered hold and a positive return duration",
      fix: "put hold end at or after arrival and before the action ends",
    });
  const pump: IAutoMovieMotionHumanReach.IOpenPalmPump | undefined = clasp?.pump;
  if (clasp !== undefined && relax <= ready)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: holdEnd,
      value: relax,
      reason: "a clasp closes and opens the hand over a hold, and the hold has no length",
      fix: "put hold end after arrival",
    });
  if (pump !== undefined) {
    AutoMovieMotionHumanRefusal.Bound.least("clasp.pump.count", pump.count, 1);
    if (!Number.isInteger(pump.count))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "clasp.pump.count",
        value: pump.count,
        reason: "a pump is a whole number of cycles",
        fix: "give a whole count of at least 1",
      });
    AutoMovieMotionHumanRefusal.Bound.above(
      "clasp.pump.amplitude",
      pump.amplitude,
      0,
      "m",
    );
  }

  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(0);
  const angles: ReturnType<typeof AutoMovieMotionHumanReach.prepareAngles> =
    AutoMovieMotionHumanReach.prepareAngles(side);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const flat: IAutoMovieMotionHumanPosture = {
    ...entry,
    joints: { ...entry.joints, ...HumanHandShape(side, "flat") },
  };
  const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    `${side}Arm`,
  );
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    humanHandFrameBones(body, side, "palm"),
  );
  const palm: ReturnType<typeof humanHandPreparePoint> =
    humanHandPreparePoint(body, side, "palm", "flat");
  /** The arm's angles with the open palm on a target, refused beyond reach. */
  const fitAt = (target: IAutoMovieRigidTransform, axis: string): Joints => {
    const goal: IAutoMovieHumanLimbGoal = prepareHumanReachTrajectoryArm(context, {
      side,
      shape: "flat",
      goal: {
        effector: { type: "hand", side, surface: "palm" },
        target: { type: "world", transform: target },
        align: "frame",
        track: "frozen",
      },
      opening: ready,
      contact: ready,
      back: 0,
      uses: [],
      variations: [],
    })(flat, ready);
    context.work?.({
      kind: "fit",
      operation: "fitHumanLimb",
      command: "AutoMovieMotionHumanReach.openPalmReturn",
    });
    const pose: IAutoMoviePose = fit(
      assemble(flat).pose,
      { ...goal, reach: "exact" },
      [side === "left" ? "right" : "left"],
    ).pose;
    const gap: number = AutoMovieEngineVector3.distance(
      palm(bones(pose)),
      target.position,
    );
    if (gap > AutoMovieEngineFilmTolerance.SITE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis,
        value: gap,
        feasible: { kind: "range", minimum: 0, maximum: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
        reason: `${context.subject}'s ${side} palm misses the offer at ${ready} s by ${gap} m`,
        fix: "put the target within reach of the open palm",
      });
    return armJoints(side, angles(pose));
  };

  const from: Joints = armJoints(side, angles(context.entry.pose));
  const atPalm: Joints = fitAt(frame, "palm");
  const blend: ReturnType<typeof AutoMovieMotionHumanHand.prepareBlend> =
    AutoMovieMotionHumanHand.prepareBlend(from, atPalm);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const clear: ReturnType<ReturnType<typeof prepareClearedHumanArm>> =
    prepareClearedHumanArm(body, side)(0);
  const transit: readonly IOfferKey[] = [0.25, 0.5, 0.75].map(
    (ratio: number): IOfferKey => {
      const pose: IAutoMoviePose = assemble({
        ...entry,
        joints: { ...entry.joints, ...blend(share(ratio)) },
      }).pose;
      const arm: IAutoMovieMotionHumanArmAngles.IAngles = angles(pose);
      return {
        time: ratio * ready,
        type: "pass",
        joints: armJoints(side, { ...arm, ...clear(pose, arm) }),
      };
    },
  );
  const keys: readonly IOfferKey[] = [
    { time: 0, type: "stop", joints: from },
    ...transit,
    { time: ready, type: "stop", joints: atPalm },
    ...(clasp === undefined
      ? relax > ready
        ? [{ time: relax, type: "stop" as const, joints: atPalm }]
        : []
      : prepareClaspKeys(clasp, ready, relax, atPalm, (lift: number): Joints => {
          // A raised or lowered palm the arm cannot reach is the pump's
          // amplitude's fault, whichever fit finds it.
          try {
            return fitAt(
              {
                ...frame,
                position: { ...frame.position, y: frame.position.y + lift },
              },
              "clasp.pump.amplitude",
            );
          } catch (error) {
            if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
              throw error;
            throw new AutoMovieMotionHumanRefusal({
              kind: "reach",
              axis: "clasp.pump.amplitude",
              value: Math.abs(lift),
              reason: `the palm ${lift > 0 ? "raised" : "lowered"} by the amplitude is beyond reach: ${error.reason}`,
              fix: "give a smaller pump amplitude",
            });
          }
        })),
    ...[...transit].reverse().map(
      (key: IOfferKey): IOfferKey => ({
        ...key,
        time: end === relax + ready
          ? end - key.time
          : end - (key.time / ready) * (end - relax),
      }),
    ),
    { time: end, type: "stop", joints: from },
  ];
  return prepareHumanPart({
    tracks: (Object.keys(atPalm) as AutoMovieHumanoidBone[]).map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          start: 0,
          end,
          bone,
          blend: "replace",
          angles: keys.map(
            ({ time, type, joints }: IOfferKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const [x, y, z] = joints[bone] ?? [0, 0, 0];
              return { type, time, value: { x, y, z } };
            },
          ),
        }),
    ),
  });
}

/** Pump keys per cycle: the peaks, the crossings and the points between. */
const PUMP_KEYS: number = 8;

/**
 * The hold's keys of a clasped hand: the digits close, the arm pumps between
 * its fits above and below the target, and the digits open by `relax`.
 */
function prepareClaspKeys(
  clasp: IAutoMovieMotionHumanReach.IOpenPalmClasp,
  ready: number,
  relax: number,
  atPalm: Joints,
  fitLifted: (lift: number) => Joints,
): IOfferKey[] {
  const hold: number = relax - ready;
  const pump: IAutoMovieMotionHumanReach.IOpenPalmPump | undefined = clasp.pump;
  const closing: number = pump === undefined ? hold / 4 : hold / pump.count / 4;
  const closed = (joints: Joints): Joints => ({ ...joints, ...clasp.fingers });
  if (pump === undefined)
    return [
      { time: ready + closing, type: "stop", joints: closed(atPalm) },
      { time: relax - closing, type: "stop", joints: closed(atPalm) },
      { time: relax, type: "stop", joints: atPalm },
    ];
  const up: ReturnType<typeof AutoMovieMotionHumanHand.prepareBlend> =
    AutoMovieMotionHumanHand.prepareBlend(atPalm, fitLifted(pump.amplitude));
  const down: ReturnType<typeof AutoMovieMotionHumanHand.prepareBlend> =
    AutoMovieMotionHumanHand.prepareBlend(atPalm, fitLifted(-pump.amplitude));
  const steps: number = pump.count * PUMP_KEYS;
  const keys: IOfferKey[] = [];
  for (let k = 1; k < steps; ++k) {
    const ratio: number = k / steps;
    const lift: number =
      Math.sin((2 * Math.PI * k) / PUMP_KEYS) * Math.sin(Math.PI * ratio) ** 2;
    const t: number = ready + ratio * hold;
    // The digits close over the first quarter cycle and open over the last.
    const digits: boolean = t >= ready + closing && t <= relax - closing;
    const arm: Joints = lift >= 0 ? up(lift) : down(-lift);
    keys.push({ time: t, type: "pass", joints: digits ? closed(arm) : arm });
  }
  keys.push({ time: relax, type: "stop", joints: atPalm });
  return keys;
}

type Joints = IAutoMovieMotionHumanPosture["joints"];

/** The offering side's shoulder, elbow, wrist and digits. */
function armJoints(
  side: AutoMovieHumanSide,
  arm: IAutoMovieMotionHumanArmAngles.IAngles,
): Joints {
  return {
    [`${side}UpperArm`]: arm.upper,
    [`${side}LowerArm`]: arm.lower,
    [`${side}Hand`]: arm.hand,
    ...arm.fingers,
  };
}

interface IOfferKey {
  time: number;
  type: "stop" | "pass";
  joints: Joints;
}
