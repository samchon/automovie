import {
  AutoMovieCoreAir,
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCoreMotionAirborneRotation,
  AutoMovieCoreMotionAirborneTakeoff,
  AutoMovieCoreMotionKeyCurve,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieTrajectoryIntegrationError,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanFloorReading } from "../body-kinematics/prepareHumanFloorReading";
import { prepareHumanFloorRest } from "../body-kinematics/prepareHumanFloorRest";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanShapeBlend } from "../pose-shape-blend/prepareHumanShapeBlend";
import { admitHumanKeyCurve } from "../prepared-tracks/admitHumanKeyCurve";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { FLIGHT_ROTATION_SHAPES } from "./FLIGHT_ROTATION_SHAPES";
import { FLIGHT_ROTATION_SIDEWAYS } from "./FLIGHT_ROTATION_SIDEWAYS";
import { FLIGHT_ROTATION_SOMERSAULT } from "./FLIGHT_ROTATION_SOMERSAULT";
import { FLIGHT_ROTATION_TWIST } from "./FLIGHT_ROTATION_TWIST";
import type { IFlightRotationTurn } from "./IFlightRotationTurn";
import type { IFlightRotationWindow } from "./IFlightRotationWindow";

/**
 * Shoot the joint-dependent take-off with the existing Yeadon, Atha and Hales
 * (1990), doi:10.1016/0021-9290(90)90372-A, Engine solvers. Playback shares
 * the judged angular trajectory and the prepared centre-of-mass curve.
 *
 * The flight leaves from the posture beneath its window's start, or, measured
 * without a window, beneath the stated release, so a measure over the same
 * take-off part reads the geometry `rotate` flies from.
 */
export function prepareHumanFlightRotation(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureRotate,
  purpose: "measure" | "play",
  window?: IFlightRotationWindow,
): IAutoMovieResult<IFlightRotationTurn, IAutoMovieMotionError, IFlightRotationTurn | null> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const start: number = window?.start ?? props.release ?? 0;
  const release: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "release",
    start,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    },
  );
  if (!release.success) return release;
  const entered: IAutoMovieResult<IAutoMovieMotionHumanPosture, IAutoMovieMotionError, null> =
    prepareHumanBeneathObservation(context)(start);
  if (!entered.success) return entered;
  const entry: IAutoMovieMotionHumanPosture = entered.value;
  const { velocity }: IAutoMovieMotionHumanFlight.IMeasureRotate = props;
  const g: number = AutoMovieCoreGravity.STANDARD;
  const targetOf: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> | undefined =
    props.land === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.prepareAt(context, { target: props.land })(
          start,
        );
  if (targetOf?.success === false)
    return withContactWarnings(targetOf, entered);
  const target: IAutoMovieVector3 | undefined = targetOf?.value.position;

  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const bonesAt: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const flat: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
  };
  const first: IAutoMovieResolvedBones = bonesAt(assemble(flat).pose);
  const firstCentre: IAutoMovieVector3 =
    AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      body.massModel,
    )(first);
  // After a horizontal push-off, the legs trail behind the hips on raised
  // heels. A shaped foot-landing flight with horizontal travel reopens its
  // legs back beneath the hips (the standing entry leg pose) so the soles land
  // flat under the target rather than pulling the hips backward during landing
  // recovery.
  const shiftedTakeoff: boolean =
    props.shape !== "straight" &&
    props.landing !== "body" &&
    target !== undefined &&
    Math.hypot(velocity.x, velocity.z) > 1e-4 &&
    Math.hypot(
      entry.root.x - context.entry.posture.root.x,
      entry.root.z - context.entry.posture.root.z,
    ) > 1e-4;
  // A back-landing arch (Fosbury flop) lifts extended takeoff legs up into an
  // L-shape after clearing the bar so the upper back/shoulders arrive on the
  // mat first rather than a trailing push-off foot hanging below the back.
  const archBackLanding: boolean =
    props.shape === "arch" && props.landing === "body";
  let terminalJoints: IAutoMovieMotionHumanPosture["joints"] = shiftedTakeoff
    ? ((): IAutoMovieMotionHumanPosture["joints"] => {
        const legs: IAutoMovieMotionHumanPosture["joints"] = { ...entry.joints };
        const legBones: ReadonlySet<string> = new Set([
          "leftUpperLeg",
          "leftLowerLeg",
          "leftFoot",
          "rightUpperLeg",
          "rightLowerLeg",
          "rightFoot",
        ]);
        for (const joint of context.entry.pose.joints) {
          if (legBones.has(joint.bone)) {
            legs[joint.bone] = [
              joint.flexion ?? 0,
              joint.abduction ?? 0,
              joint.twist ?? 0,
            ];
          }
        }
        return legs;
      })()
    : archBackLanding
      ? buildArchBackLandingJoints(entry.joints)
      : entry.joints;
  let last: IAutoMovieResolvedBones = terminalJoints !== entry.joints
    ? bonesAt(assemble({ ...flat, joints: terminalJoints }).pose)
    : first;
  let lastCentre: IAutoMovieVector3 = terminalJoints !== entry.joints
    ? AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(
        body.massModel,
      )(last)
    : firstCentre;
  const q0: IAutoMovieQuaternion = humanPostureHeading(entry);
  const origin: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    entry.root,
    AutoMovieCoreQuaternion.rotateVector(q0, firstCentre),
  );
  const twist: number = props.twists ?? 0;
  const frame: IAutoMovieQuaternion | undefined =
    props.axis === "sagittal" ? FLIGHT_ROTATION_SIDEWAYS : undefined;
  const yaw: IAutoMovieQuaternion | undefined = target === undefined
    ? undefined
    : FLIGHT_ROTATION_TWIST(360 * twist);
  let hipGap: ((orientation: IAutoMovieQuaternion) => number) | undefined;
  let somersaults: number;
  if (props.somersaults === "hipFirst") {
    if (frame !== undefined || props.landing !== "body" || target === undefined)
      return withContactWarnings(refuseHumanMotion({
        kind: "parameter", axis: "somersaults", value: props.somersaults,
        reason: "a hip-first turn needs a transverse rotation and a body landing plane",
        fix: "set a landing target, use body height and choose the transverse axis",
      }, context.offset + start), entered, targetOf);
    // Brent (1973), chapter 5. Minimize the height of the pelvis
    // above its nearest competitor between upright and supine.
    let gap: (orientation: IAutoMovieQuaternion) => number = prepareHipGap(
      terminalJoints,
    );
    let fit: AutoMovieCoreMath.IBracketedMinimumResult = AutoMovieCoreMath.bracketedMinimum(
      (turns: number): number => gap(requested(turns)),
      -0.25,
      0,
      AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE / 360,
    );
    // When entering from a running stride, a trailing bent leg can hang below
    // the pelvis in the frozen takeoff pose. Bring the legs forward and arms
    // clear into a hip-first landing shape during flight if that clears the hip.
    if (fit.value >= 0) {
      const clearJoints: IAutoMovieMotionHumanPosture["joints"] =
        buildHipFirstLandingJoints(entry.joints);
      const clearGap: (orientation: IAutoMovieQuaternion) => number =
        prepareHipGap(clearJoints);
      const clearFit: AutoMovieCoreMath.IBracketedMinimumResult =
        AutoMovieCoreMath.bracketedMinimum(
          (turns: number): number => clearGap(requested(turns)),
          -0.25,
          0,
          AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE / 360,
        );
      if (clearFit.value < 0) {
        terminalJoints = clearJoints;
        last = bonesAt(assemble({ ...flat, joints: terminalJoints }).pose);
        lastCentre =
          AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(
            body.massModel,
          )(last);
        gap = clearGap;
        fit = clearFit;
      }
    }
    hipGap = gap;
    if (fit.value >= 0)
      return withContactWarnings(refuseHumanMotion({
        kind: "reach", axis: "land", value: fit.value,
        reason: "another part reaches the landing plane before the hips",
        fix: "lift the arms and legs clear of the landing side or change the twist",
      }, context.offset + start, target), entered, targetOf);
    somersaults = fit.at;
  } else somersaults = props.somersaults;
  // The endpoint shape reopens into the terminal joints. Its terminal
  // attitude determines the chosen bearing height relative to the centre.
  const rest = target !== undefined && props.landing === "body"
    ? prepareHumanFloorRest(body)
    : undefined;
  const lower: ((orientation: IAutoMovieQuaternion) => number) | undefined =
    target === undefined
      ? undefined
      : rest === undefined
        ? prepareLowerFoot()
        : (orientation: IAutoMovieQuaternion): number => {
            const posed: ReturnType<typeof rest> =
              rest({ ...flat, joints: terminalJoints, ...humanPostureHeadingAngles(orientation), limbs: {} });
            return -posed.floor - AutoMovieCoreQuaternion.rotateVector(orientation, lastCentre).y;
          };
  const drop: number =
    target === undefined
      ? 0
      : origin.y - target.y + lower!(requested(somersaults));
  const terminalDiffers: boolean = terminalJoints !== entry.joints;
  const projectile: ReturnType<typeof AutoMovieCoreAir.prepareProjectile> =
    AutoMovieCoreAir.prepareProjectile({
      origin,
      velocity: { ...velocity },
      gravity: { x: 0, y: -g, z: 0 },
    });

  interface ISolvedFlight {
    duration: number;
    end: number;
    closed: number;
    open: number;
    apex: number;
    joints: (time: number) => IAutoMovieMotionHumanPosture["joints"];
    solution: ReturnType<typeof AutoMovieCoreMotionAirborneTakeoff.prepareSolve>;
    centres: IAutoMovieVector3[];
    step: number;
  }

  function solveForDrop(
    targetDrop: number,
  ): IAutoMovieResult<ISolvedFlight, IAutoMovieMotionError, null> {
    const discriminant: number = velocity.y ** 2 + 2 * g * targetDrop;
    if (discriminant < 0)
      return withContactWarnings(refuseLanding(discriminant, start, target ?? origin), entered, targetOf);
    const landingSpeed: number = Math.sqrt(discriminant);
    const duration: number = velocity.y < 0 && targetDrop > 0
      ? (2 * targetDrop) / (landingSpeed - velocity.y)
      : (velocity.y + landingSpeed) / g;
    if (duration <= 0)
      return withContactWarnings(refuseLanding(duration, start, target ?? origin), entered, targetOf);
    const end: number = window?.end ?? start + duration;
    const expected: number = start + duration;
    if (
      Math.abs(end - expected) >
      16 * Number.EPSILON * Math.max(1, end, expected)
    )
      return withContactWarnings(refuseHumanMotion({
        kind: "parameter",
        axis: "end",
        value: end,
        feasible: { kind: "range", minimum: expected, maximum: expected, unit: "s" },
        reason: "the rotation window must end at the ballistic touchdown second",
        fix: "use the duration returned by measureRotate",
      }, context.offset + end), entered, targetOf);
    const closed: number = window?.closed ?? start + duration / 5;
    const open: number = window?.open ?? end - duration / 5;
    const close: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      "closed",
      closed,
      {
        kind: "range",
        minimum: start,
        maximum: end,
        unit: "s",
        open: "both",
      },
    );
    if (!close.success) return withContactWarnings(close, entered, targetOf);
    const reopen: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      "open",
      open,
      {
        kind: "range",
        minimum: closed,
        maximum: end,
        unit: "s",
        open: "maximum",
      },
    );
    if (!reopen.success) return withContactWarnings(reopen, entered, targetOf);
    const apex: number = Math.max(0, Math.min(duration, velocity.y / g));
    const joints: (time: number) => IAutoMovieMotionHumanPosture["joints"] =
      prepareJoints(end, closed, open);
    const initial: IAutoMovieIntegrateAirborneRotation.IHistory | undefined =
      props.shape === "straight" && !terminalDiffers
        ? AutoMovieCoreMotionAirborneRotation.prepareFixed(
            body.massModel,
            body.skeleton,
            first,
            { start, end },
          )
        : undefined;
    const intervalCount: number = Math.max(4, Math.ceil(duration * 120));
    if (!Number.isSafeInteger(intervalCount)) return withContactWarnings(refuseHumanMotion({
      kind: "parameter", axis: "duration", value: duration,
      reason: "the turning flight has no representable pose sample count",
      fix: "shorten the ballistic flight",
    }, context.offset + start, origin), entered, targetOf);
    const step: number = (end - start) / intervalCount;
    const centres: IAutoMovieVector3[] = [];
    const settleAt: number = start + 0.35 * duration;
    const history: IAutoMovieIntegrateAirborneRotation.IHistory = initial ??
      AutoMovieCoreMotionAirborneRotation.prepareTabulated(
        body.massModel,
        (time: number): IAutoMovieResolvedBones =>
          time === start || (props.shape === "straight" && !terminalDiffers)
            ? first
            : time === end
              ? last
              : bonesAt(assemble({ ...flat, joints: joints(time) }).pose),
        {
          start, end, step,
          ...(props.shape !== "straight" && closed < open
            ? { hold: { start: closed, end: open } }
            : props.shape === "straight" && terminalDiffers && settleAt < end
              ? { hold: { start: settleAt, end } }
              : {}),
        },
        purpose === "measure"
          ? undefined
          : (index: number, centre: IAutoMovieVector3): void => {
              centres[index] = centre;
            },
      );
    const solution: ReturnType<typeof AutoMovieCoreMotionAirborneTakeoff.prepareSolve> =
      AutoMovieCoreMotionAirborneTakeoff.prepareSolve({
        history,
        start,
        end,
        q0,
        ...(frame === undefined ? {} : { frame }),
        somersault: somersaults,
        twist,
        tolerance: (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
      });
    return {
      success: true,
      value: {
        duration,
        end,
        closed,
        open,
        apex,
        joints,
        solution,
        centres,
        step,
      },
    };
  }

  let solvedResult: ReturnType<typeof solveForDrop> = solveForDrop(drop);
  if (!solvedResult.success) return solvedResult;
  // When the angular solver's small terminal residual leaves the lowest body
  // collider slightly above the landing plane (by a few microns), one exact
  // vertical closure pass extends the ballistic flight to true zero clearance.
  if (
    target !== undefined &&
    props.landing === "body" &&
    window === undefined &&
    solvedResult.value.solution.success &&
    solvedResult.value.solution.value.met
  ) {
    const firstSolved: ISolvedFlight = solvedResult.value;
    const endHeight: number =
      projectile(firstSolved.duration).position.y +
      lower!(firstSolved.solution.value.flight.orientation(firstSolved.end)) -
      target.y;
    if (endHeight > 0 && endHeight <= AutoMovieCoreFilmTolerance.SITE) {
      const closedResult: ReturnType<typeof solveForDrop> = solveForDrop(
        drop + endHeight + 1e-6,
      );
      if (closedResult.success) solvedResult = closedResult;
    }
  }
  const { duration, end, closed, open, apex, joints, solution, centres, step }: ISolvedFlight =
    solvedResult.value;
  const candidate: typeof solution.value = solution.value;
  // The four secants of a modified Akima tangent use two neighbours
  // on each side. Keep those at both transitions and join the identical
  // interior centres with one flat span. The engine's vector reader is
  // already the cubic; no sampled polynomial reconstruction is needed.
  const keys: AutoMovieCoreMotionKeyCurve.IVectorKey[] = [];
  for (let i: number = 0; i < centres.length; ++i) {
    if (props.shape !== "straight" && i >= 2 && i + 2 < centres.length &&
        start + (i - 2) * step >= closed && start + (i + 2) * step <= open)
      continue;
    keys.push({
      time: i === centres.length - 1 ? end : start + i * step,
      type: "pass",
      value: centres[i]!,
    });
  }
  const curve: ReturnType<typeof admitHumanKeyCurve<AutoMovieCoreMotionKeyCurve.IPreparedVector>> | undefined =
    keys.length === 0
      ? undefined
      : admitHumanKeyCurve(
          AutoMovieCoreMotionKeyCurve.prepareVector(keys, { peak: false }),
          context,
        );
  if (curve?.success === false)
    return withContactWarnings(curve, entered, targetOf);
  const centre: (time: number) => IAutoMovieVector3 = curve === undefined
    ? (): IAutoMovieVector3 => firstCentre
    : (time: number): IAutoMovieVector3 => curve.value.at(time);
  const value: IFlightRotationTurn = {
    measure: {
      duration,
      momentum: AutoMovieCoreVector3.length(candidate.momentum),
      apex: velocity.y * apex - (g / 2) * apex ** 2,
    },
    closed,
    apex: start + apex,
    open,
    end: candidate.flight.end,
    read: (time: number): IAutoMovieMotionHumanPosture => {
      const orientation: IAutoMovieQuaternion = candidate.flight.orientation(
        time,
      );
      return {
        ...humanPostureHeadingAngles(orientation),
        root: AutoMovieCoreVector3.subtract(
          projectile(time - start).position,
          AutoMovieCoreQuaternion.rotateVector(orientation, centre(time)),
        ),
        joints: joints(time),
        limbs: {},
      };
    },
  };
  function finding(
    source: IAutoMovieTrajectoryIntegrationError,
  ): IAutoMovieMotionError {
    return toHumanMotionError(
      {
        kind: "reach",
        axis: "rotation",
        value: source.time,
        reason: source.reason,
        fix: source.fix,
        source,
      },
      context.offset + source.time,
      value.read(source.time).root,
      source.severity,
    );
  }
  const warnings: IAutoMovieMotionError[] = [
    ...(entered.warnings ?? []),
    ...(targetOf?.warnings ?? []),
    ...(solution.warnings?.map(finding) ?? []),
    ...(curve?.warnings ?? []),
  ];
  const notices: Pick<ReturnType<typeof prepareHumanFlightRotation>, "warnings"> =
    warnings.length === 0 ? {} : { warnings };
  if (!solution.success) return {
    success: false,
    value: value.end > start ? value : null,
    errors: solution.errors.map(finding),
    ...notices,
  };
  if (!solution.value.met) {
    const { residual } = solution.value;
    const refusal = refuseHumanMotion(
      {
        kind: "parameter",
        axis: Math.abs(residual.twist) > Math.abs(residual.somersault)
          ? "twists"
          : "somersaults",
        value: [props.somersaults, twist],
        reason: "the take-off solver could not reach the requested terminal attitude",
        fix: "reduce the turns or increase the flight duration",
      },
      context.offset + end,
      value.read(end).root,
    );
    return { ...refusal, value, ...notices };
  }
  if (target !== undefined) {
    const arrived: IAutoMovieVector3 = projectile(duration).position;
    const orientation: IAutoMovieQuaternion = candidate.flight.orientation(end);
    // The angular solve has a finite residual. Confirm that the realized
    // landing still reaches the intended support before the other bones.
    if (hipGap !== undefined) {
      const gap: number = hipGap(orientation);
      if (gap >= 0)
        return { ...refuseHumanMotion({
          kind: "reach", axis: "land", value: gap,
          reason: "the solved turn does not reach the ground on the hips first",
          fix: "increase the clearance of the arms or change the twist",
        }, context.offset + end, value.read(end).root), value, ...notices };
    }
    const height: number = arrived.y + lower!(orientation) - target.y;
    const miss: number = props.landingPlacement === "height"
      ? Math.abs(height)
      : frameMiss(arrived, orientation, target, height);
    if (miss > AutoMovieCoreFilmTolerance.SITE)
      return { ...refuseLanding(miss, end, value.read(end).root), value, ...notices };
  }
  return { success: true, value, ...notices };

  function frameMiss(
    arrived: IAutoMovieVector3,
    orientation: IAutoMovieQuaternion,
    destination: IAutoMovieVector3,
    height: number,
  ): number {
    const terminal: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      arrived,
      AutoMovieCoreQuaternion.rotateVector(orientation, lastCentre),
    );
    return Math.hypot(
      terminal.x - destination.x,
      height,
      terminal.z - destination.z,
    );
  }

  // Rotation moves the support points but preserves sphere and capsule radii.
  function prepareHipGap(
    jointsAtLand: IAutoMovieMotionHumanPosture["joints"],
  ): (rotation: IAutoMovieQuaternion) => number {
    const reading: ReturnType<ReturnType<typeof prepareHumanFloorReading>["read"]> =
      prepareHumanFloorReading(body, [], []).read({
        ...flat,
        joints: jointsAtLand,
        limbs: {},
      });
    const lifts: number[] = reading.spots.map(
      (point: IAutoMovieVector3, index: number): number => point.y - reading.heights[index]!,
    );
    const hips: boolean[] = reading.of.map(
      (index: number): boolean => reading.owners[index] === "hips",
    );
    return (rotation: IAutoMovieQuaternion): number => {
      let pelvis: number = Infinity;
      let other: number = Infinity;
      for (let i: number = 0; i < reading.spots.length; i++) {
        const y: number = AutoMovieCoreQuaternion.rotateVectorY(rotation, reading.spots[i]!) -
          lifts[i]!;
        if (hips[i]) pelvis = Math.min(pelvis, y);
        else other = Math.min(other, y);
      }
      return pelvis - other;
    };
  }

  function buildHipFirstLandingJoints(
    source: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] {
    const next: IAutoMovieMotionHumanPosture["joints"] = { ...source };
    const read = (
      bone: keyof IAutoMovieMotionHumanPosture["joints"],
    ): readonly [number, number, number] =>
      source[bone] ?? [0, 0, 0];
    for (const side of ["left", "right"] as const) {
      const hip = read(`${side}UpperLeg`);
      const knee = read(`${side}LowerLeg`);
      const ankle = read(`${side}Foot`);
      const arm = read(`${side}UpperArm`);
      const elbow = read(`${side}LowerArm`);
      // Lift hips forward and keep knees folded clear of the ground so neither
      // foot extends downward during a low-altitude running launch.
      next[`${side}UpperLeg`] = [Math.max(hip[0], 45), hip[1], hip[2]];
      next[`${side}LowerLeg`] = [Math.max(knee[0], 45), knee[1], knee[2]];
      next[`${side}Foot`] = [Math.max(ankle[0], 5), ankle[1], ankle[2]];
      next[`${side}UpperArm`] =
        [Math.max(arm[0], 55), Math.max(arm[1], 15), arm[2]];
      next[`${side}LowerArm`] = [Math.min(elbow[0], 35), elbow[1], elbow[2]];
    }
    return next;
  }

  function buildArchBackLandingJoints(
    source: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] {
    const next: IAutoMovieMotionHumanPosture["joints"] = { ...source };
    const read = (
      bone: keyof IAutoMovieMotionHumanPosture["joints"],
    ): readonly [number, number, number] =>
      source[bone] ?? [0, 0, 0];
    for (const side of ["left", "right"] as const) {
      const hip = read(`${side}UpperLeg`);
      const knee = read(`${side}LowerLeg`);
      const ankle = read(`${side}Foot`);
      const arm = read(`${side}UpperArm`);
      next[`${side}UpperLeg`] = [Math.max(hip[0], 35), hip[1], hip[2]];
      next[`${side}LowerLeg`] = [Math.max(knee[0], 45), knee[1], knee[2]];
      next[`${side}Foot`] = [Math.max(ankle[0], 0), ankle[1], ankle[2]];
      next[`${side}UpperArm`] = [Math.max(arm[0], 30), arm[1], arm[2]];
    }
    return next;
  }

  function requested(turns: number): IAutoMovieQuaternion {
    const multiply: typeof AutoMovieCoreQuaternion.multiply =
      AutoMovieCoreQuaternion.multiply;
    const turn: IAutoMovieQuaternion = multiply(
      FLIGHT_ROTATION_SOMERSAULT(360 * turns),
      yaw!,
    );
    return multiply(
      q0,
      frame === undefined
        ? turn
        : multiply(
            multiply(frame, turn),
            AutoMovieCoreQuaternion.inverse(frame),
          ),
    );
  }

  function prepareLowerFoot(): (orientation: IAutoMovieQuaternion) => number {
    // The ball and heel are the same material points checked by the landing
    // law. A raised heel must not put the neutral ankle height on the floor.
    const sole: IAutoMovieVector3[] = (["ballLeft", "heelLeft", "ballRight", "heelRight"] as const)
      .map((name): IAutoMovieVector3 => {
        const socket: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets[name];
        const point: IAutoMovieVector3 =
          AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(last[AutoMovieCoreBoneIndex[socket.bone]]!);
        return AutoMovieCoreVector3.subtract(point, lastCentre);
      });
    return (orientation: IAutoMovieQuaternion): number =>
      Math.min(...sole.map((point: IAutoMovieVector3): number =>
        AutoMovieCoreQuaternion.rotateVector(orientation, point).y,
      ));
  }

  function prepareJoints(
    end: number,
    closed: number,
    open: number,
  ): (time: number) => IAutoMovieMotionHumanPosture["joints"] {
    if (props.shape === "straight") {
      if (!terminalDiffers) return () => ({ ...entry.joints });
      const blend: ReturnType<typeof prepareHumanShapeBlend> =
        prepareHumanShapeBlend(entry.joints, terminalJoints);
      const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
        AutoMovieCoreMotionSampling.prepareMinimumJerk();
      const rate: number = 1 / (0.35 * (end - start));
      return (time: number): IAutoMovieMotionHumanPosture["joints"] =>
        blend(share(Math.max(0, Math.min(1, (time - start) * rate))));
    }
    const key: ReturnType<typeof prepareExerciseKeyFrom> = prepareExerciseKeyFrom(
      body,
    );
    const shape: IAutoMovieMotionHumanExerciseKey.IKey = props.shape === "arch"
      // AutoMovie eb9a001caed3a263b994c92a27c0cd49d8ac988f,
      // sport/internal/AutoMovieMotionHumanHighJump.ts, arched.
      ? key({ spine: [-25, 0, 0], chest: [-20, 0, 0], neck: -30 },
          { hip: -20, knee: 80, ankle: -20, shoulder: 10, raise: 15, elbow: 20 })
      : key({}, FLIGHT_ROTATION_SHAPES[props.shape]);
    const closedJoints: IAutoMovieMotionHumanPosture["joints"] = {
      ...entry.joints,
      ...shape.joints,
    };
    const closeBlend: ReturnType<typeof prepareHumanShapeBlend> =
      prepareHumanShapeBlend(entry.joints, closedJoints);
    const openBlend: ReturnType<typeof prepareHumanShapeBlend> = terminalDiffers
      ? prepareHumanShapeBlend(terminalJoints, closedJoints)
      : closeBlend;
    const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
      AutoMovieCoreMotionSampling.prepareMinimumJerk();
    const closingRate: number = 1 / (closed - start);
    const openingRate: number = 1 / (end - open);
    return (time: number): IAutoMovieMotionHumanPosture["joints"] =>
      time < closed
        ? closeBlend(share((time - start) * closingRate))
        : time <= open
          ? closeBlend(1)
          : openBlend(share((end - time) * openingRate));
  }

  function refuseLanding(
    value: number,
    time: number,
    point: IAutoMovieVector3,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return refuseHumanMotion({
      kind: "reach",
      axis: "land",
      value,
      reason: "the turning flight has no descending arrival at its landing target",
      fix: "choose a landing on the ballistic path or change the take-off velocity",
    }, context.offset + time, point);
  }
}
