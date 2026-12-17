import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionKeyCurve,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareRangeHumanElbow } from "../action-preparation/prepareRangeHumanElbow";
import { prepareClearedHumanArm } from "../arm-clearance/HumanArmClearance";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { palmExtent } from "../ball-sport/plan-ball-sport/palmExtent";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { readHumanBone } from "../body-kinematics/readHumanBone";
import { solveHumanCarryAbduction } from "../body-kinematics/solveHumanCarryAbduction";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { frameBones as humanHandFrameBones } from "../hand-placement/human-hand/frameBones";
import { preparePoint as humanHandPreparePoint } from "../hand-placement/human-hand/preparePoint";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { observeHumanReach } from "../reach-placement/observeHumanReach";
import { prepareHumanReachTrajectoryArmResult } from "../reach-placement/prepareHumanReachTrajectoryArmResult";
import { straight } from "../reach/straight";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";

/**
 * Fit the open palm once and carry the arm and its fingers on one out-and-back path.
 *
 * The transport uses the displayed entry's angles, including the fingers. The
 * opposite arm stays posed throughout. Clearance keys reuse the shoulder and
 * elbow corrections of HumanArmClearance with the digits at each key's aperture.
 * The return retraces the same keys, so it never carries a flat hand back against
 * the thigh as the arm arrives at its original position.
 *
 * By default a clasp closes the digits over the first quarter of the first pump cycle
 * (a quarter of the hold without a pump) and opens them over the last. A pump
 * fits the arm again with the palm raised and lowered by its amplitude, and
 * keys the arm between those fits on the sin-squared enveloped sine of
 * `count` cycles over the hold, so it starts and stops at rest.
 */
export function prepareHumanOpenPalmReturn<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  { side, phases, time, holdEnd, frame: target, clasp, setback = 0 }: IAutoMovieMotionHumanReach.IOpenPalmReturn<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const ready: number = phases.time(time);
  const relax: number = phases.time(holdEnd);
  const end: number = phases.end;
  const distance: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "setback",
    setback,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "m",
    },
  );
  if (!distance.success)
    return humanValidationFailure(context, distance.errors, ready);
  if (ready <= 0)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: time,
      value: ready,
      reason: "the open palm has no time to reach its goal",
      fix: "give the offer a positive approach duration",
    }], ready);
  if (relax < ready || end <= relax)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: holdEnd,
      value: relax,
      reason: "the open palm needs an ordered hold and a positive return duration",
      fix: "put hold end at or after arrival and before the action ends",
    }], relax);
  const pump: IAutoMovieMotionHumanReach.IOpenPalmPump | undefined = clasp?.pump;
  if (clasp !== undefined && relax <= ready)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: holdEnd,
      value: relax,
      reason: "a clasp closes and opens the hand over a hold, and the hold has no length",
      fix: "put hold end after arrival",
    }], relax);
  if (pump !== undefined) {
    const timing: IAutoMovieMotionHumanReach.IOpenPalmPumpTiming | undefined = pump.timing;
    if (timing !== undefined && !(ready < timing.start && timing.start < timing.end &&
        timing.end <= timing.release && timing.release < relax))
      return humanValidationFailure(context, [{
        kind: "parameter",
        axis: "clasp.pump.timing",
        value: timing,
        reason: "the pump must fit inside the clasp, with time to close and open the hand",
        fix: "start after palm arrival, finish by release and release before departure",
      }], ready);
    const count: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      "clasp.pump.count",
      pump.count,
      {
        kind: "range",
        minimum: 1,
        maximum: null,
        unit: "",
      },
    );
    if (!count.success)
      return humanValidationFailure(context, count.errors, ready);
    if (!Number.isInteger(pump.count))
      return humanValidationFailure(context, [{
        kind: "parameter",
        axis: "clasp.pump.count",
        value: pump.count,
        reason: "a pump is a whole number of cycles",
        fix: "give a whole count of at least 1",
      }], ready);
    const amplitude: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      "clasp.pump.amplitude",
      pump.amplitude,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "m",
        open: "minimum",
      },
    );
    if (!amplitude.success)
      return humanValidationFailure(context, amplitude.errors, ready);
  }

  const beneath: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context, end);
  const observed: ReturnType<typeof beneath> = beneath(0);
  if (!observed.success) return observed;
  const entry: IAutoMovieMotionHumanPosture = observed.value;
  const angles: ReturnType<typeof AutoMovieMotionHumanReach.prepareAngles> =
    AutoMovieMotionHumanReach.prepareAngles(side);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const flat: IAutoMovieMotionHumanPosture = {
    ...entry,
    joints: {
      ...entry.joints,
      ...(clasp?.offered ?? HumanHandShape(side, "flat")),
    },
  };
  const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    `${side}Arm`,
  );
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    humanHandFrameBones(body, side, "palm"),
  );
  // An offered hand and the clasp that can follow it share one anatomical
  // site. A flat strike approaches the heel's support plane from setback.
  const contactShape: "flat" | "relaxed" =
    clasp === undefined && setback > 0 ? "flat" : "relaxed";
  const palm: ReturnType<typeof humanHandPreparePoint> =
    humanHandPreparePoint(body, side, "palm", contactShape);
  const flattened: IAutoMoviePose = assemble(flat).pose;
  /** The arm's angles with the open palm on a target, refused beyond reach. */
  function fitAt(
    target: IAutoMovieRigidTransform,
    axis: string,
  ): IAutoMovieResult<Joints, IAutoMovieMotionError, null> {
    const planned: ReturnType<typeof prepareHumanReachTrajectoryArmResult> = prepareHumanReachTrajectoryArmResult(
      context,
      {
        side,
        shape: contactShape,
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
      },
    );
    if (!planned.success) return planned;
    const targetGoal: ReturnType<typeof observeHumanReach<IAutoMovieHumanLimbGoal>> = observeHumanReach(
      planned.value,
      flat,
      ready,
    );
    if (!targetGoal.success) return withContactWarnings(targetGoal, planned);
    const goal: IAutoMovieHumanLimbGoal = targetGoal.value;
    context.work?.({
      kind: "fit",
      operation: "fitHumanLimb",
      command: "AutoMovieMotionHumanReach.openPalmReturn",
    });
    const fitted: ReturnType<typeof fit> = fit(
      flattened,
      { ...goal, reach: "exact" },
      [side === "left" ? "right" : "left"],
      undefined,
      undefined,
      context.offset + ready,
    );
    if (!fitted.success)
      return withContactWarnings(fitted, planned, targetGoal);
    const pose: IAutoMoviePose = fitted.value.pose;
    const gap: number = AutoMovieCoreVector3.distance(
      palm(bones(pose)),
      target.position,
    );
    if (gap > AutoMovieCoreFilmTolerance.SITE)
      return withContactWarnings(humanValidationFailure(context, [{
        kind: "reach",
        axis,
        value: gap,
        feasible: { kind: "range", minimum: 0, maximum: AutoMovieCoreFilmTolerance.SITE, unit: "m" },
        reason: `${context.subject}'s ${side} palm misses the offer at ${ready} s by ${gap} m`,
        fix: "put the target within reach of the open palm",
      }], ready, target.position), planned, targetGoal, fitted);
    return withContactWarnings(
      { ...fitted, value: armJoints(side, angles(pose)) },
      planned,
      targetGoal,
    );
  }

  const from: Joints = armJoints(side, angles(context.entry.pose));
  // Each striking palm heel takes half the skin at the contact plane,
  // as in a clap. A clasp instead fits both hands at its own shared site.
  const frame: IAutoMovieRigidTransform = setback === 0 || clasp !== undefined
    ? target
    : {
        rotation: target.rotation,
        position: AutoMovieCoreRigidTransform.preparePoint(target)({
          x: 0,
          y: -Math.max(0, palmExtent(body, side) - HUMAN_ARM_TRAJECTORY_DEPTH / 2),
          z: 0,
        }),
      };
  const arrival: ReturnType<typeof fitAt> = withContactWarnings(
    fitAt(frame, "palm"),
    observed,
  );
  if (!arrival.success) return arrival;
  const atPalm: Joints = arrival.value;
  const strike: ReturnType<typeof fitAt> | undefined = setback === 0
    ? undefined
    : fitAt(
        {
          rotation: frame.rotation,
          position: AutoMovieCoreRigidTransform.preparePoint(frame)({
            x: 0,
            y: -setback,
            z: 0,
          }),
        },
        "setback",
      );
  if (strike?.success === false) return withContactWarnings(strike, arrival);
  const before: number = ready - Math.min(straight(setback), ready / 2);
  const raised: Joints = strike?.value ?? atPalm;
  const blend: ReturnType<typeof AutoMovieMotionHumanHand.prepareBlend> =
    AutoMovieMotionHumanHand.prepareBlend(from, raised);
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  // Keep one spatial refinement step of reserve inside the 10 mm self-clearance
  // allowance so cubic Hermite pass segments between knots stay clear at 48-96 Hz.
  const clear: ReturnType<ReturnType<typeof prepareClearedHumanArm>> =
    prepareClearedHumanArm(
      body,
      side,
      [],
      HUMAN_ARM_TRAJECTORY_DEPTH - AutoMovieCoreFilmTolerance.REFINEMENT,
    )(0);
  // A raised palm would sweep through its partner on a joint-space arc.
  // The wrist's Cartesian chord (MoveIt CartesianInterpolator) gives its
  // distance from the shoulder. Follow that distance with elbow flexion,
  // keeping the shoulder swing continuous even at the folded arm's limit.
  const fold: ReturnType<typeof prepareFold> | undefined =
    strike === undefined ? undefined : prepareFold();
  function prepareFold(): (progress: number, joints: Joints) => Joints {
    const wrist: number = AutoMovieCoreBoneIndex[`${side}Hand`];
    const shoulder: number = AutoMovieCoreBoneIndex[`${side}UpperArm`];
    const elbow: AutoMovieHumanoidBone = `${side}LowerArm`;
    const maximum: number = AutoMovieCoreKinematics.getConstraint(
      elbow, readHumanBone(body, elbow)?.constraint ?? null,
    )?.flexion?.max ?? 0;
    // Keep room beside the waist for the fully folded forearm throughout
    // the lift. The last stretch brings the elbow in to its fitted strike.
    const out: number = solveHumanCarryAbduction(body, side, maximum);
    const read: ReturnType<typeof preparePoseBones> =
      preparePoseBones(body, [`${side}Hand`, `${side}UpperArm`]);
    const initial: ReturnType<typeof read> = read(context.entry.pose);
    const final: ReturnType<typeof read> = read(assemble({
      ...entry, joints: { ...entry.joints, ...raised },
    }).pose);
    const point: ReturnType<typeof AutoMovieCoreVector3.prepareLerp> =
      AutoMovieCoreVector3.prepareLerp(
        initial[wrist]!.worldPosition,
        final[wrist]!.worldPosition,
      );
    const { upperArm, forearm }: typeof body.measure = body.measure;
    const reach: number = upperArm + forearm;
    const flexion: ReturnType<typeof prepareRangeHumanElbow> = prepareRangeHumanElbow(
      upperArm,
      forearm,
    );
    const radians: number = Math.PI / 180;
    // The forearm turns the shoulder-to-wrist line away from the upper arm.
    function bearing(flex: number): number {
      return Math.atan2(
        forearm * Math.sin(flex),
        upperArm + forearm * Math.cos(flex),
      );
    }
    return (progress: number, joints: Joints): Joints => {
      const upper: IAutoMovieMotionHumanArmAngles.IAngles["upper"] = joints[`${side}UpperArm`]!;
      const lower: IAutoMovieMotionHumanArmAngles.IAngles["lower"] = joints[elbow]!;
      const radius: number = AutoMovieCoreVector3.distance(
        initial[shoulder]!.worldPosition,
        point(progress),
      );
      const angle: number = Math.min(maximum, flexion(radius, reach) / radians);
      const turn: number = (bearing(angle * radians) -
        bearing(lower[0] * radians)) /
        radians;
      return {
        ...joints,
        [`${side}UpperArm`]: [
          upper[0] - turn,
          Math.max(upper[1], out),
          upper[2],
        ],
        [elbow]: [angle, lower[1], lower[2]],
      };
    };
  }
  const transitRatios: readonly number[] = [
    0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875,
  ];
  const transitWarnings: IAutoMovieMotionError[] = [];
  function clearedTransitKey(ratio: number, time: number): IOfferKey {
    let under: IAutoMovieMotionHumanPosture = entry;
    if (context.beneath?.length) {
      const sample: ReturnType<typeof beneath> = beneath(time);
      if (sample.warnings !== undefined)
        transitWarnings.push(...sample.warnings);
      if (sample.success) under = sample.value;
    }
    const progress: number = share(ratio);
    const blended: Joints = blend(progress);
    const joints: Joints = fold === undefined
      ? blended
      : fold(progress, blended);
    const pose: IAutoMoviePose = assemble({
      ...under,
      joints: { ...under.joints, ...joints },
    }).pose;
    const arm: IAutoMovieMotionHumanArmAngles.IAngles = angles(pose);
    return {
      time,
      type: "pass",
      joints: armJoints(side, { ...arm, ...clear(pose, arm) }),
    };
  }
  const transit: IOfferKey[] = transitRatios.map((ratio: number): IOfferKey =>
    clearedTransitKey(ratio, ratio * before),
  );
  if (strike !== undefined)
    transit.push({ time: before, type: "pass", joints: raised });
  const approach: readonly IOfferKey[] = [
    { time: 0, type: "stop", joints: from },
    ...transit,
    { time: ready, type: "stop", joints: atPalm },
  ];
  const hold: ReturnType<typeof prepareClaspKeys> = clasp === undefined
    ? {
        success: true,
        value: relax > ready
          ? [{ time: relax, type: "stop", joints: atPalm }]
          : [],
      }
    : prepareClaspKeys(clasp, ready, relax, atPalm, fitLifted);
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(arrival.warnings ?? []),
    ...(strike?.warnings ?? []),
    ...(hold.warnings ?? []),
    ...transitWarnings,
  ];
  const notes: Pick<typeof arrival, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (!hold.success) return { ...hold, value: part(approach, ready), ...notes };
  const returnTime = (approachTime: number): number =>
    end === relax + ready
      ? end - approachTime
      : end - (approachTime / ready) * (end - relax);
  const returning: readonly IOfferKey[] = context.beneath?.length
    ? [
        ...(strike === undefined ? [] : [{ time: returnTime(before), type: "pass" as const, joints: raised }]),
        ...[...transitRatios].reverse().map(
          (ratio: number): IOfferKey => clearedTransitKey(ratio, returnTime(ratio * before)),
        ),
      ]
    : [...transit].reverse().map(
        (key: IOfferKey): IOfferKey => ({ ...key, time: returnTime(key.time) }),
      );
  const keys: readonly IOfferKey[] = [
    ...approach,
    ...hold.value,
    ...returning,
    { time: end, type: "stop", joints: from },
  ];
  return { success: true, value: part(keys, end), ...notes };

  function fitLifted(lift: number): ReturnType<typeof fitAt> {
    const plane: ReturnType<typeof fitAt> = fitAt(
      {
        ...frame,
        position: { ...frame.position, y: frame.position.y + lift },
      },
      "clasp.pump.amplitude",
    );
    if (plane.success) return plane;
    return { ...plane, errors: plane.errors.map((
      error: IAutoMovieMotionError,
    ): IAutoMovieMotionError =>
      error.kind !== "reach" ? error : {
        ...error,
        axis: "clasp.pump.amplitude",
        path: "clasp.pump.amplitude",
        value: Math.abs(lift),
        reason: `the palm ${lift > 0 ? "raised" : "lowered"} by the amplitude is beyond reach: ${error.reason}`,
        expected: "give a smaller pump amplitude",
        fix: "give a smaller pump amplitude",
        feasible: null,
        source: error,
      }) };
  }

  function part(
    keys: readonly IOfferKey[],
    until: number,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanPart({
    tracks: (Object.keys(atPalm) as AutoMovieHumanoidBone[]).map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          start: 0,
          end: until,
          bone,
          blend: "replace",
          angles: keys.map(
            (
              { time, type, joints }: IOfferKey,
            ): AutoMovieCoreMotionKeyCurve.IVectorKey => {
              const [x, y, z] = joints[bone] ?? [0, 0, 0];
              return { type, time, value: { x, y, z } };
            },
          ),
        }),
    ),
    });
  }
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
  fitLifted: (
    lift: number,
  ) => IAutoMovieResult<Joints, IAutoMovieMotionError, null>,
): IAutoMovieResult<readonly IOfferKey[], IAutoMovieMotionError, null> {
  const hold: number = relax - ready;
  const pump: IAutoMovieMotionHumanReach.IOpenPalmPump | undefined = clasp.pump;
  const timing: IAutoMovieMotionHumanReach.IOpenPalmPumpTiming | undefined = pump?.timing;
  const closing: number = timing === undefined
    ? hold / (pump?.count ?? 1) / 4
    : 0;
  function closed(joints: Joints): Joints {
    return { ...joints, ...clasp.fingers };
  }
  const grip: Joints = closed(atPalm);
  if (pump === undefined)
    return { success: true, value: [
      { time: ready + closing, type: "stop", joints: grip },
      { time: relax - closing, type: "stop", joints: grip },
      { time: relax, type: "stop", joints: atPalm },
    ] };
  const raised: ReturnType<typeof fitLifted> = fitLifted(pump.amplitude);
  const lowered: ReturnType<typeof fitLifted> = fitLifted(-pump.amplitude);
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(raised.warnings ?? []),
    ...(lowered.warnings ?? []),
  ];
  const notes: Pick<ReturnType<typeof fitLifted>, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (!raised.success || !lowered.success)
    return { success: false, value: null, errors: [
      ...(raised.success ? [] : raised.errors), ...(lowered.success ? [] : lowered.errors),
    ], ...notes };
  const up: ReturnType<typeof AutoMovieMotionHumanHand.prepareBlend> =
    AutoMovieMotionHumanHand.prepareBlend(atPalm, raised.value);
  const down: ReturnType<typeof AutoMovieMotionHumanHand.prepareBlend> =
    AutoMovieMotionHumanHand.prepareBlend(atPalm, lowered.value);
  const start: number = timing?.start ?? ready;
  const span: number = timing === undefined ? hold : timing.end - start;
  const steps: number = pump.count * PUMP_KEYS;
  const keys: IOfferKey[] = [];
  if (timing !== undefined)
    keys.push({ time: start, type: "stop", joints: grip });
  for (let k = 1; k < steps; ++k) {
    const ratio: number = k / steps;
    const lift: number =
      Math.sin((2 * Math.PI * k) / PUMP_KEYS) * Math.sin(Math.PI * ratio) ** 2;
    const t: number = start + ratio * span;
    // Explicit timing keeps the fingers closed throughout the pump.
    const digits: boolean = timing !== undefined ||
      (t >= ready + closing &&
      t <= relax - closing);
    const arm: Joints = lift >= 0 ? up(lift) : down(-lift);
    keys.push({ time: t, type: "pass", joints: digits ? closed(arm) : arm });
  }
  if (timing !== undefined) {
    keys.push({ time: timing.end, type: "stop", joints: grip });
    if (timing.release > timing.end)
      keys.push({ time: timing.release, type: "stop", joints: grip });
  }
  keys.push({ time: relax, type: "stop", joints: atPalm });
  return { success: true, value: keys, ...notes };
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
