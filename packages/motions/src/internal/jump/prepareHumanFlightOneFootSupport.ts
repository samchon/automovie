import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanFlightIncoming } from "../airborne-motion/prepareHumanFlightIncoming";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { prepareHumanMaterialContactFloorBones } from "../material-contact/geometry/prepareHumanMaterialContactFloorBones";
import { prepareFlightLandOneFootCourse } from "../motion-compiler/flight/prepareFlightLandOneFootCourse";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { UP } from "../reference-frames/UP";
import { humanBeneathPosed } from "../reference-frames/humanBeneathPosed";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import type { IOneFootRoll } from "./IOneFootRoll";
import type { IOneFootRootCourse } from "./IOneFootRootCourse";
import type { IOneFootSupport } from "./IOneFootSupport";
import { JUMP_PUSH_SPEED_LIMIT } from "./JUMP_PUSH_SPEED_LIMIT";
import { ONE_FOOT_UP_LIMIT } from "./ONE_FOOT_UP_LIMIT";
import { oneFootReachRefusal } from "./oneFootReachRefusal";
import { prepareHumanFlightPushArms } from "./prepareHumanFlightPushArms";
import { prepareHumanFootOffset } from "./prepareHumanFootOffset";
import { prepareHumanPostureShort } from "./prepareHumanPostureShort";
import { prepareOneFootPushCourse } from "./prepareOneFootPushCourse";
import { prepareOneFootRocker } from "./prepareOneFootRocker";

/** Prepare a single displayed support through absorption or ball-pivot push. */
export function prepareHumanFlightOneFootSupport(
  context: IAutoMovieMotionHumanActionContext,
  props: IOneFootSupport,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { start, end, clockEnd, side, height }: IOneFootSupport = props;
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const takeoff: boolean = props.type === "takeoff";
  const landing: boolean = props.type === "landing";
  const ranges = props.type === "landing" ? [
    ["start", start, 0, clockEnd, "s", undefined],
    ["end", end, start, clockEnd, "s", "minimum"],
    ["depth", props.depth, 0, 130, "deg", undefined],
  ] as const : [
    ["start", start, 0, clockEnd, "s", undefined],
    ["pivot", props.pivot, start, clockEnd, "s", "both"],
    ["end", end, props.pivot, clockEnd, "s", "minimum"],
    ["depth", props.type === "rebound" ? props.depth : undefined, 0, null, "m", "minimum"],
    ["heel", props.heel, 0, 45, "deg", "minimum"],
    ["velocity.y", props.velocity.y, 0, null, "m/s", "minimum"],
  ] as const;
  for (const [axis, value, minimum, maximum, unit, open] of ranges) {
    if (value === undefined) continue;
    const admitted = admitHumanNumericRange(axis, value, {
      kind: "range",
      minimum,
      maximum,
      unit,
      ...(open === undefined ? {} : { open }),
    });
    if (!admitted.success) return admitted;
  }
  const arrivedAt =
    takeoff ? undefined : prepareHumanFlightIncoming(context, start);
  if (arrivedAt?.success === false) return arrivedAt;
  const incoming = arrivedAt?.value;
  const posture: IAutoMovieMotionHumanPosture =
    incoming?.posture ??
      humanBeneathPosed(context.entry.pose, context.entry.posture);
  if (
    !takeoff &&
    incoming?.motion === undefined &&
    entry.base.kind !== "airborne"
  )
    return withContactWarnings(oneFootReachRefusal("start", start, "touchdown needs a descending displayed approach", context.offset + start, posture.root), arrivedAt);
  const rawV0: IAutoMovieVector3 = incoming?.motion?.((
    pose: IAutoMovieMotionHumanPosture,
  ): IAutoMovieVector3 => pose.root) ??
    entry.velocity.linear;
  // A running one-foot takeoff cut at heel-strike can inherit a brief upward
  // gait bounce (`rawV0.y > 0`); begin compression from a non-rising vertical
  // rate while preserving full incoming descent for landings and rebounds.
  const v0: IAutoMovieVector3 = takeoff && rawV0.y > 0
    ? { x: rawV0.x, y: 0, z: rawV0.z }
    : rawV0;
  if (!takeoff) {
    const descending = admitHumanNumericRange("incoming descent", -v0.y, {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "m/s",
      open: "minimum",
    });
    if (!descending.success) return withContactWarnings(descending, arrivedAt);
  }

  const foot: AutoMovieHumanoidBone = `${side}Foot`;
  const toes: AutoMovieHumanoidBone = `${side}Toes`;
  const knee: AutoMovieHumanoidBone = `${side}LowerLeg`;
  const limb: AutoMovieHumanLimb = `${side}Leg`;
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const free: "Left" | "Right" = side === "left" ? "Right" : "Left";
  const heelSocket: AutoMovieHumanoidSocket = `heel${suffix}`;
  const soleSocket: AutoMovieHumanoidSocket = `sole${suffix}`;
  const ballSocket: AutoMovieHumanoidSocket = `ball${suffix}`;
  const plate: readonly AutoMovieHumanoidSocket[] = [
    heelSocket,
    soleSocket,
    ballSocket,
  ];
  const toeSocket: AutoMovieHumanoidSocket = `toe${suffix}`;
  const freeSole: readonly AutoMovieHumanoidSocket[] = [
    `heel${free}`,
    `ball${free}`,
    `toe${free}`,
  ];
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
    body,
  );
  const bonesAt: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    foot,
    knee,
    ...[...plate, toeSocket, ...freeSole].map((socket) => body.surfaces.sockets[socket].bone),
  ]);
  const admitted: IAutoMoviePose = assemble(posture).pose;
  const shown: IAutoMovieResolvedBones = bonesAt(admitted);
  const ankle: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[foot]]!;
  const up: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    ankle.worldRotation,
    UP,
  );
  const heelPoint: IAutoMovieVector3 = point(shown, heelSocket);
  const solePoint: IAutoMovieVector3 = point(shown, soleSocket);
  const ballPoint: IAutoMovieVector3 = point(shown, ballSocket);
  const plateClearances: readonly number[] = [
    heelPoint.y - height,
    solePoint.y - height,
    ballPoint.y - height,
  ];
  const arrivedLevel: boolean =
    up.y >= ONE_FOOT_UP_LIMIT &&
    plateClearances.every((c: number): boolean => Math.abs(c) <= AutoMovieCoreFilmTolerance.SITE);
  // A running one-foot takeoff cut at heel-strike (or forefoot-strike) arrives
  // pitched with the striking contact on the declared plane and the rest of the
  // sole above it. Roll the foot smoothly onto the flat sole over the loading
  // compression (`start -> course.bottom`, biomechanical heel rocker) before
  // pivoting onto the ball (`course.bottom -> end`).
  let strikeSocket: AutoMovieHumanoidSocket | undefined;
  let fixedStrike: IAutoMovieVector3 | undefined;
  let strikeLocal: IAutoMovieVector3 | undefined;
  let flatRotation: IAutoMovieRigidTransform["rotation"] | undefined;
  let tiltAxisX: number = 0;
  let tiltAxisZ: number = 0;
  let tiltAngle: number = 0;
  if (!arrivedLevel) {
    const lowestClearance: number = Math.min(...plateClearances);
    const heelGap: number = Math.abs(heelPoint.y - height);
    const ballGap: number = Math.abs(ballPoint.y - height);
    const bestGap: number = Math.min(heelGap, ballGap);
    if (
      takeoff &&
      up.y > 0.7 &&
      bestGap <= AutoMovieCoreFilmTolerance.SITE &&
      lowestClearance >= -AutoMovieCoreFilmTolerance.SITE
    ) {
      strikeSocket = heelGap <= ballGap ? heelSocket : ballSocket;
      fixedStrike = strikeSocket === heelSocket ? heelPoint : ballPoint;
      strikeLocal = body.surfaces.sockets[strikeSocket].point;
      const tiltSin: number = Math.hypot(up.z, up.x);
      if (tiltSin > 1e-12) {
        tiltAxisX = -up.z / tiltSin;
        tiltAxisZ = up.x / tiltSin;
        tiltAngle = Math.acos(Math.max(-1, Math.min(1, up.y)));
        const half: number = 0.5 * tiltAngle;
        const s: number = Math.sin(half);
        flatRotation = AutoMovieCoreQuaternion.normalize(
          AutoMovieCoreQuaternion.multiply(
            { x: tiltAxisX * s, y: 0, z: tiltAxisZ * s, w: Math.cos(half) },
            ankle.worldRotation,
          ),
        );
      } else {
        flatRotation = ankle.worldRotation;
      }
    } else {
      if (up.y < ONE_FOOT_UP_LIMIT)
        return withContactWarnings(oneFootReachRefusal("support", up.y, "the bearing foot must arrive level", context.offset + start, ankle.worldPosition), arrivedAt);
      for (let i: number = 0; i < plate.length; ++i) {
        const clearance: number = plateClearances[i]!;
        if (Math.abs(clearance) > AutoMovieCoreFilmTolerance.SITE)
          return withContactWarnings(oneFootReachRefusal(plate[i]!, clearance, "the displayed foot must arrive on its declared plane", context.offset + start, point(shown, plate[i]!)), arrivedAt);
      }
    }
  }

  const toe: IAutoMovieJointPose | undefined = admitted.joints.find(
    (joint: IAutoMovieJointPose): boolean => joint.bone === toes,
  );
  const angles: readonly [number, number, number] = [
    toe?.flexion ?? 0,
    toe?.abduction ?? 0,
    toe?.twist ?? 0,
  ];
  const flatAngles: readonly [number, number, number] =
    flatRotation !== undefined ? [0, 0, 0] : angles;
  const sole: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "sole")(
    flatAngles[0],
  );
  const arrived: IAutoMovieVector3 = point(shown, soleSocket);
  const target: IAutoMovieRigidTransform | undefined = props.type === "landing"
    ? props.target
    : undefined;
  if (target !== undefined && (
    AutoMovieCoreVector3.distance(target.position, arrived) > AutoMovieCoreFilmTolerance.SITE ||
    AutoMovieCoreQuaternion.angle(target.rotation, ankle.worldRotation) * 180 / Math.PI > AutoMovieCoreFilmTolerance.SITE_ATTITUDE ||
    AutoMovieCoreQuaternion.rotateVector(target.rotation, UP).y < ONE_FOOT_UP_LIMIT
  ))
    return withContactWarnings(oneFootReachRefusal("target", target.position, "the displayed sole must meet its fixed, level landing target", context.offset + start, arrived), arrivedAt);
  const rotation: IAutoMovieRigidTransform["rotation"] =
    target?.rotation ?? flatRotation ?? ankle.worldRotation;
  const flatStrike: IAutoMovieVector3 | undefined = fixedStrike === undefined
    ? undefined
    : { x: fixedStrike.x, y: Math.max(fixedStrike.y, height), z: fixedStrike.z };
  const flat: IAutoMovieMotionHumanFoot.IPlacement = flatRotation !== undefined
    ? {
        ankle: AutoMovieCoreVector3.subtract(
          flatStrike!,
          AutoMovieCoreQuaternion.rotateVector(flatRotation, strikeLocal!),
        ),
        rotation: flatRotation,
      }
    : !landing
      ? { ankle: ankle.worldPosition, rotation: ankle.worldRotation }
      : {
          ankle: AutoMovieCoreVector3.subtract(
            target?.position ?? { ...arrived, y: height },
            AutoMovieCoreQuaternion.rotateVector(rotation, sole),
          ),
          rotation,
        };
  const fixedSole: IAutoMovieVector3 = flatRotation !== undefined
    ? AutoMovieCoreVector3.add(
        flat.ankle,
        AutoMovieCoreQuaternion.rotateVector(flat.rotation, sole),
      )
    : (target?.position ?? (landing ? { ...arrived, y: height } : arrived));
  const fixedBall: IAutoMovieVector3 | undefined = landing
    ? undefined
    : flatRotation !== undefined
      ? AutoMovieCoreVector3.add(
          flat.ankle,
          AutoMovieCoreQuaternion.rotateVector(
            flat.rotation,
            body.surfaces.sockets[ballSocket].point,
          ),
        )
      : point(shown, ballSocket);
  const toeFloorClearance: number = (() => {
    if (landing) return 0;
    if (flatRotation === undefined)
      return Math.max(
        0,
        prepareHumanMaterialContactFloorBones(body, [toes])(shown, fixedBall!.y)?.clearance ?? Infinity,
      );
    const mtpOffset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "mtp")();
    const flatToesPos: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      flat.ankle,
      AutoMovieCoreQuaternion.rotateVector(flat.rotation, mtpOffset),
    );
    const flatBones: (IAutoMovieResolvedBone | undefined)[] = [...shown];
    const toeIdx: number = AutoMovieCoreBoneIndex[toes];
    flatBones[toeIdx] = {
      ...shown[toeIdx]!,
      worldPosition: flatToesPos,
      worldRotation: flat.rotation,
    };
    return Math.max(
      0,
      prepareHumanMaterialContactFloorBones(body, [toes])(flatBones, fixedBall!.y)?.clearance ?? Infinity,
    );
  })();
  const rocker: ((weight: number) => IOneFootRoll) | undefined = props.type === "landing"
    ? undefined
    : prepareOneFootRocker(
        body,
        side,
        flat,
        fixedBall!,
        flatAngles,
        props.heel,
        toeFloorClearance,
      );
  const hip: IAutoMovieVector3 | undefined = props.type === "rebound"
    ? undefined
    : prepareHipJoints(body)(posture.root, humanPostureHeading(posture), posture.joints.hips)[side];
  const depth: number = props.type === "landing"
    ? 0
    : props.type === "rebound"
      ? props.depth
      : props.depth === undefined
        ? 0.12 * body.measure.hipHeight
        : prepareHumanPostureShort(body)(props.depth)(hip!, flat.ankle);
  if (props.type === "takeoff") {
    const compression = admitHumanNumericRange("depth", depth, {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "m",
      open: "minimum",
    });
    if (!compression.success)
      return withContactWarnings(compression, arrivedAt);
  }
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const lifted: IAutoMovieVector3 | undefined = rocker?.(1).placement.ankle;
  let rise: number = lifted === undefined ? 0 : lifted.y - flat.ankle.y;
  let advance: IAutoMovieVector3 | undefined;
  if (props.type === "takeoff" && v0.x === 0 && v0.z === 0) {
    // The stationary quintic in prepareHumanFlightTakeoff (23f45cfe81)
    // starts horizontal travel at the bottom. Its minimum course leaves
    // the planted leg enough span to pivot on the ball at the chosen rate.
    const seconds: number = (end - props.pivot) / JUMP_PUSH_SPEED_LIMIT;
    advance =
      { x: props.velocity.x * seconds, y: 0, z: props.velocity.z * seconds };
    const span: number = AutoMovieCoreVector3.distance(hip!, flat.ankle);
    const x: number = hip!.x + advance.x - lifted!.x;
    const z: number = hip!.z + advance.z - lifted!.z;
    const vertical: number = span * span - x * x - z * z;
    if (vertical <= 0)
      return withContactWarnings(oneFootReachRefusal("velocity", props.velocity, "the planted leg cannot span the push", context.offset + end, hip!), arrivedAt);
    rise = Math.min(rise, lifted!.y + Math.sqrt(vertical) - hip!.y);
  } else if (props.type === "takeoff") {
    // A running takeoff carries horizontal root travel across the planted ball
    // over `start -> end`, angling the pushing leg forward at release. Bound
    // the terminal hip height to the exact geometric reach sphere of the
    // extended leg (`thigh + shank`) from the raised ball ankle.
    const bearingSpan: number = props.pivot - start;
    const pushSpan: number = end - props.pivot;
    const midX: number = 0.5 * (v0.x + props.velocity.x);
    const midZ: number = 0.5 * (v0.z + props.velocity.z);
    const endDx: number = 0.5 * (v0.x +
      midX) * bearingSpan +
      0.5 * (midX +
      props.velocity.x) * pushSpan;
    const endDz: number = 0.5 * (v0.z +
      midZ) * bearingSpan +
      0.5 * (midZ +
      props.velocity.z) * pushSpan;
    const maxReach: number =
      body.measure.thigh + body.measure.shank -
        AutoMovieCoreFilmTolerance.REFINEMENT;
    const x: number = hip!.x + endDx - lifted!.x;
    const z: number = hip!.z + endDz - lifted!.z;
    const vertical: number = maxReach * maxReach - x * x - z * z;
    if (vertical > 0)
      rise = Math.min(rise, lifted!.y + Math.sqrt(vertical) - hip!.y);
  }
  const prepared: ReturnType<typeof prepareOneFootPushCourse> = props.type === "landing"
    ? prepareFlightLandOneFootCourse(
        body,
        {
          root: posture.root,
          velocity: v0,
          hip: hip!,
          ankle: flat.ankle,
          sole: fixedSole,
          start,
          end,
          ...(props.depth === undefined ? {} : { depth: props.depth }),
        },
        context.offset + start,
      )
    : prepareOneFootPushCourse(
        posture.root,
        v0,
        props,
        depth,
        rise,
        share,
        advance,
      );
  if (!prepared.success) return withContactWarnings(prepared, arrivedAt);
  const course: IOneFootRootCourse = prepared.value;
  const swing: ReturnType<typeof prepareHumanFlightPushArms> = prepareHumanFlightPushArms(
    posture.joints,
    props.type === "takeoff" && props.arms,
  );
  const kneeOffset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    shown[AutoMovieCoreBoneIndex[knee]]!.worldPosition,
    posture.root,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(
    body,
  );
  // A running one-foot push carries the entry's residual angular velocity
  // (e.g. gait pelvic oscillation or curved approach) smoothly to zero by
  // takeoff via `prepareCarriedRate`, matching `prepareJumpPush`.
  const omega: IAutoMovieVector3 = entry.velocity.angular;
  const omegaSpeed: number = takeoff ? AutoMovieCoreVector3.length(omega) : 0;
  const turnCarry: ((t: number) => number) | undefined = omegaSpeed > 0
    ? AutoMovieCoreMotionSampling.prepareCarriedRate(end - start)
    : undefined;
  const baseHeading = omegaSpeed > 0 ? humanPostureHeading(posture) : undefined;
  const omegaAxis: IAutoMovieVector3 | undefined = omegaSpeed > 0
    ? {
        x: omega.x / omegaSpeed,
        y: omega.y / omegaSpeed,
        z: omega.z / omegaSpeed,
      }
    : undefined;
  const channels: typeof HUMAN_CHANNEL_ORDER = HUMAN_CHANNEL_ORDER;
  const name: string = `flightOneFoot${takeoff ? "Takeoff" : landing ? "Landing" : "Support"}:${side}:${start}:${end}`;
  const freeSide: "left" | "right" = side === "left" ? "right" : "left";
  const freeHipBone: AutoMovieHumanoidBone = `${freeSide}UpperLeg`;
  const freeKneeBone: AutoMovieHumanoidBone = `${freeSide}LowerLeg`;
  const entryFreeHip: readonly [number, number, number] =
    posture.joints[freeHipBone] ?? [0, 0, 0];
  const entryFreeKnee: readonly [number, number, number] =
    posture.joints[freeKneeBone] ?? [0, 0, 0];
  let freeTuck: number = 0;
  // A placed action can round its closing second past this local endpoint.
  // Hold the outgoing posture there so the next action reads its release.
  let exit: IAutoMovieMotionHumanPosture = sample(end);
  let past: IAutoMovieMotionHumanPosture = end === clockEnd ? exit : posture;
  let terminal: IAutoMoviePose | undefined;
  let compressed: IAutoMovieResolvedBones | undefined;
  const warnings: IAutoMovieMotionError[] = [
    ...(arrivedAt?.warnings ?? []),
    ...(prepared.warnings ?? []),
  ];
  // If a running takeoff's deep compression would lower a frozen trailing
  // swing leg into the ground, apply the minimum smooth free-knee drive
  // (`start -> course.bottom`) that keeps the free foot clear through compression.
  if (takeoff) {
    const minFreeAt = (tuck: number): number => {
      freeTuck = tuck;
      const check = resolve(sample(course.bottom));
      const checkBones: IAutoMovieResolvedBones = bonesAt(check.pose);
      let low: number = Infinity;
      for (const socket of freeSole) {
        const c: number = point(checkBones, socket).y - height;
        if (c < low) low = c;
      }
      return low;
    };
    if (
      minFreeAt(0) <= AutoMovieCoreFilmTolerance.RIGID &&
      minFreeAt(1) > AutoMovieCoreFilmTolerance.RIGID
    ) {
      let lo: number = 0;
      let hi: number = 1;
      const targetClear: number = 0.02;
      for (let it: number = 0; it < 6; ++it) {
        const mid: number = 0.5 * (lo + hi);
        if (minFreeAt(mid) >= targetClear) hi = mid;
        else lo = mid;
      }
      freeTuck = hi;
      exit = sample(end);
      past = end === clockEnd ? exit : posture;
    } else {
      freeTuck = 0;
    }
  }
  for (const time of [start, course.bottom, end]) {
    const fitted: IAutoMovieResult<ReturnType<typeof resolve>, IAutoMovieMotionError, null> =
      readHumanValidation(
        context,
        (): ReturnType<typeof resolve> => resolve(read(time)),
        time,
      );
    if (!fitted.success) return withContactWarnings(fitted, { warnings });
    const admission: typeof fitted.value.admission = fitted.value.admission;
    if (admission?.success === false)
      return withContactWarnings(admission, { warnings });
    warnings.push(...(admission?.warnings ?? []));
    terminal = fitted.value.pose;
    const displayed: IAutoMovieResolvedBones = bonesAt(terminal);
    if (time === course.bottom) compressed = displayed;
    const pivot: boolean = !landing && time >= course.bottom;
    const heelEntry: boolean = strikeSocket !== undefined &&
      time < course.bottom;
    const socket: AutoMovieHumanoidSocket = pivot
      ? ballSocket
      : heelEntry
        ? strikeSocket!
        : soleSocket;
    const fixed: IAutoMovieVector3 = pivot
      ? fixedBall!
      : heelEntry
        ? fixedStrike!
        : fixedSole;
    const bearing = point(displayed, socket);
    const error: number = AutoMovieCoreVector3.distance(bearing, fixed);
    if (error > AutoMovieCoreFilmTolerance.SITE)
      return withContactWarnings(oneFootReachRefusal(socket, error, "the fitted support must keep its displayed contact", context.offset + time, bearing), { warnings });
    const toePoint = point(displayed, toeSocket);
    const toeClearance: number = toePoint.y - height;
    if (toeClearance < -AutoMovieCoreFilmTolerance.RIGID)
      return withContactWarnings(oneFootReachRefusal(toeSocket, toeClearance, "the toe must articulate above the floor as the heel rises", context.offset + time, toePoint), { warnings });
  }
  // The swing leg keeps its displayed angles, so its lowest world clearance
  // occurs exactly where the root reaches its deepest compression.
  for (const socket of freeSole) {
    const shownPoint = point(compressed!, socket);
    const clearance: number = shownPoint.y - height;
    if (clearance <= AutoMovieCoreFilmTolerance.RIGID)
      return withContactWarnings(oneFootReachRefusal(socket, clearance, "the other leg must clear the support throughout compression", context.offset + course.bottom, shownPoint), { warnings });
  }
  const tracks: IAutoMovieMotionHumanPreparedPart["tracks"][number][] = [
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
  ];
  if (!landing && end < clockEnd) {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...exit.joints };
    for (const { bone, flexion, abduction, twist } of terminal!.joints)
      joints[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
    const lifted: IAutoMovieMotionHumanPosture = { ...exit, joints, limbs: {} };
    tracks.push({
      type: "posture",
      name: `${name}:released`,
      slot: 0,
      start: end,
      end: clockEnd,
      over: false,
      channels,
      driven: channels,
      read: (): IAutoMovieMotionHumanPosture => lifted,
    });
  }
  const support: IAutoMovieMotionHumanContactWindowGround | IAutoMovieMotionHumanContactWindowPropSupport = props.on ?? {
    kind: "ground",
    height,
  };
  const plantEnd: number = landing ? end : course.bottom;
  const value = prepareHumanPart({
    tracks,
    contacts: [
      { part: foot, kind: "plant", socket: { type: "point", point: sole }, start: start / clockEnd, end: plantEnd / clockEnd, support },
      ...(landing ? [] : [{ part: foot, kind: "pivot" as const, socket: "ball" as const, start: plantEnd / clockEnd, end: end / clockEnd, support }]),
    ],
    events: props.type === "takeoff"
      ? [{ name: "takeoff", time: end }]
      : props.type === "landing"
        ? [{ name: "touchdown", time: start }, { name: "stood", time: end }]
        : [{ name: "touchdown", time: start }, { name: "ballPivot", time: course.bottom }, { name: "takeoff", time: end }],
    ...(landing ? { ends: { kind: "standing" as const } }
      : takeoff || end === clockEnd ? { ends: { kind: "airborne" as const } } : {}),
  });
  return withContactWarnings({ success: true, value }, { warnings });

  function point(
    bones: IAutoMovieResolvedBones,
    socket: AutoMovieHumanoidSocket,
  ): IAutoMovieVector3 {
    const site: IAutoMovieMotionHumanBody["surfaces"]["sockets"][AutoMovieHumanoidSocket] =
      body.surfaces.sockets[socket];
    const from: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[site.bone]]!;
    return AutoMovieCoreVector3.add(
      from.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(from.worldRotation, site.point),
    );
  }

  function read(t: number): IAutoMovieMotionHumanPosture {
    if (t < end) return sample(t);
    return t === end ? exit : past;
  }

  function sample(t: number): IAutoMovieMotionHumanPosture {
    if (t < start) return posture;
    const root: IAutoMovieVector3 = course.position(t);
    const weight: number = course.rock(t);
    const roll: IOneFootRoll | undefined = !landing && t >= course.bottom
      ? rocker!(weight)
      : undefined;
    let placement: IAutoMovieMotionHumanFoot.IPlacement = roll?.placement ??
      flat;
    let contactOffset: IAutoMovieVector3 = roll?.offset ?? sole;
    let toeJoint: readonly [number, number, number] | undefined;
    if (flatRotation !== undefined && t < course.bottom) {
      const spanDown: number = course.bottom - start;
      const u: number = spanDown > 0 ? share((t - start) / spanDown) : 1;
      const half: number = 0.5 * u * tiltAngle;
      const s: number = Math.sin(half);
      const rot: IAutoMovieRigidTransform["rotation"] =
        tiltAngle > 0
          ? AutoMovieCoreQuaternion.normalize(
              AutoMovieCoreQuaternion.multiply(
                { x: tiltAxisX * s, y: 0, z: tiltAxisZ * s, w: Math.cos(half) },
                ankle.worldRotation,
              ),
            )
          : ankle.worldRotation;
      placement = {
        ankle: AutoMovieCoreVector3.subtract(
          {
            x: fixedStrike!.x,
            y: fixedStrike!.y + (flatStrike!.y - fixedStrike!.y) * u,
            z: fixedStrike!.z,
          },
          AutoMovieCoreQuaternion.rotateVector(rot, strikeLocal!),
        ),
        rotation: rot,
      };
      contactOffset = strikeLocal!;
      toeJoint = [
        angles[0] * (1 - u),
        angles[1] * (1 - u),
        angles[2] * (1 - u),
      ];
    } else if (
      flatRotation !== undefined &&
      (roll === undefined ||
      weight === 0)
    ) {
      toeJoint = flatAngles;
    }
    const arms: IAutoMovieMotionHumanPosture["joints"] = swing(weight);
    const goal: IAutoMovieHumanLimbGoal = {
      point: placement.ankle,
      rotation: placement.rotation,
      bend: AutoMovieCoreVector3.add(root, kneeOffset),
      contact: contactOffset,
      planted: true,
      reach: "exact",
    };
    let yaw: number = posture.yaw;
    let pitch: number = posture.pitch;
    let rollAngle: number = posture.roll;
    if (
      turnCarry !== undefined &&
      omegaAxis !== undefined &&
      baseHeading !== undefined
    ) {
      const k: number = turnCarry(t - start);
      if (k !== 0) {
        const half: number = 0.5 * omegaSpeed * k;
        const s: number = Math.sin(half);
        const turned = humanPostureHeadingAngles(
          AutoMovieCoreQuaternion.multiply(
            {
              x: omegaAxis.x * s,
              y: omegaAxis.y * s,
              z: omegaAxis.z * s,
              w: Math.cos(half),
            },
            baseHeading,
          ),
        );
        yaw =
          posture.yaw + ((((turned.yaw -
          posture.yaw) %
          360) +
          540) %
          360) - 180;
        pitch = turned.pitch;
        rollAngle = turned.roll;
      }
    }
    let joints: IAutoMovieMotionHumanPosture["joints"] =
      roll !== undefined && weight !== 0
        ? { ...arms, [toes]: [roll.flexion, flatAngles[1], flatAngles[2]] }
        : toeJoint !== undefined
          ? { ...arms, [toes]: toeJoint }
          : arms;
    if (freeTuck > 0) {
      const spanDown: number = course.bottom - start;
      const drive: number = t >= course.bottom
        ? 1
        : spanDown > 0
          ? share((t - start) / spanDown)
          : 1;
      const w: number = freeTuck * drive;
      if (w > 0) {
        const hipTarget: number = Math.max(entryFreeHip[0], 85);
        const kneeTarget: number = Math.max(entryFreeKnee[0], 95);
        joints = {
          ...joints,
          [freeHipBone]: [
            entryFreeHip[0] + (hipTarget - entryFreeHip[0]) * w,
            entryFreeHip[1],
            entryFreeHip[2],
          ],
          [freeKneeBone]: [
            entryFreeKnee[0] + (kneeTarget - entryFreeKnee[0]) * w,
            entryFreeKnee[1],
            entryFreeKnee[2],
          ],
        };
      }
    }
    return {
      ...posture,
      yaw,
      pitch,
      roll: rollAngle,
      root,
      joints,
      limbs: { [limb]: goal },
    };
  }
}
