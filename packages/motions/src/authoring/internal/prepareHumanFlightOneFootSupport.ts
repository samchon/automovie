import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { jumpPath } from "../../compose/airborne/jumpPath";
import { HUMAN_CHANNEL_ORDER } from "../../compose/internal/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_ROTATION_PITCH } from "../../posture/internal/HUMAN_FOOT_ROTATION_PITCH";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareHumanBeneath } from "./prepareHumanBeneath";
import { prepareHumanFlightIncoming } from "./prepareHumanFlightIncoming";
import { prepareHumanFlightPushArms } from "./prepareHumanFlightPushArms";

/** Prepare a single displayed support through absorption or ball-pivot push. */
export function prepareHumanFlightOneFootSupport(
  context: IAutoMovieMotionHumanActionContext,
  props: IOneFootSupport,
): IAutoMovieMotionHumanPreparedPart {
  const { start, end, clockEnd, side, height }: IOneFootSupport = props;
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const bound = AutoMovieMotionHumanRefusal.Bound;
  const takeoff: boolean = props.type === "takeoff";
  const landing: boolean = props.type === "landing";
  bound.within("start", start, 0, clockEnd, "s");
  if (props.type === "landing") {
    bound.within("end", end, start, clockEnd, "s", "minimum");
    if (props.depth !== undefined) bound.within("depth", props.depth, 0, 130, "deg");
  } else {
    bound.within("pivot", props.pivot, start, clockEnd, "s", "both");
    bound.within("end", end, props.pivot, clockEnd, "s", "minimum");
    if (props.type === "rebound") bound.above("depth", props.depth, 0, "m");
    bound.within("heel", props.heel, 0, 45, "deg", "minimum");
    bound.above("velocity.y", props.velocity.y, 0, "m/s");
  }
  const incoming: ReturnType<typeof prepareHumanFlightIncoming> | undefined =
    takeoff ? undefined : prepareHumanFlightIncoming(context, start);
  const posture: IAutoMovieMotionHumanPosture =
    incoming?.posture ?? prepareHumanBeneath(context)(start);
  if (!takeoff && incoming?.motion === undefined && entry.base.kind !== "airborne")
    throw refuse("start", start, "touchdown needs a descending displayed approach");
  const v0: IAutoMovieVector3 = incoming?.motion?.((pose): IAutoMovieVector3 => pose.root) ?? entry.velocity.linear;
  if (!takeoff) bound.above("incoming descent", -v0.y, 0, "m/s");

  const foot: AutoMovieHumanoidBone = `${side}Foot`;
  const toes: AutoMovieHumanoidBone = `${side}Toes`;
  const knee: AutoMovieHumanoidBone = `${side}LowerLeg`;
  const limb: AutoMovieHumanLimb = `${side}Leg`;
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const free: "Left" | "Right" = side === "left" ? "Right" : "Left";
  const soleSocket: AutoMovieHumanoidSocket = `sole${suffix}`;
  const ballSocket: AutoMovieHumanoidSocket = `ball${suffix}`;
  const plate: readonly AutoMovieHumanoidSocket[] = [
    `heel${suffix}`,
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
  const ankle = shown[AutoMovieEngineBoneIndex[foot]]!;
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    ankle.worldRotation,
    UP,
  );
  if (up.y < UP_LIMIT)
    throw refuse("support", up.y, "the bearing foot must arrive level");
  for (const socket of plate) {
    const clearance: number = point(shown, socket).y - height;
    if (Math.abs(clearance) > AutoMovieEngineFilmTolerance.SITE)
      throw refuse(socket, clearance, "the displayed foot must arrive on its declared plane");
  }

  const toe = admitted.joints.find((joint) => joint.bone === toes);
  const angles: readonly [number, number, number] = [
    toe?.flexion ?? 0,
    toe?.abduction ?? 0,
    toe?.twist ?? 0,
  ];
  const sole: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "sole")(
    angles[0],
  );
  const arrived: IAutoMovieVector3 = point(shown, soleSocket);
  const target: IAutoMovieRigidTransform | undefined = props.type === "landing"
    ? props.target
    : undefined;
  if (target !== undefined && (
    AutoMovieEngineVector3.distance(target.position, arrived) > AutoMovieEngineFilmTolerance.SITE ||
    AutoMovieEngineQuaternion.angle(target.rotation, ankle.worldRotation) * 180 / Math.PI > AutoMovieEngineFilmTolerance.SITE_ATTITUDE ||
    AutoMovieEngineQuaternion.rotateVector(target.rotation, UP).y < UP_LIMIT
  ))
    throw refuse("target", target.position, "the displayed sole must meet its fixed, level landing target");
  const fixedSole: IAutoMovieVector3 = target?.position ?? (landing ? { ...arrived, y: height } : arrived);
  const rotation: IAutoMovieRigidTransform["rotation"] = target?.rotation ?? ankle.worldRotation;
  const flat: IAutoMovieMotionHumanFoot.IPlacement = !landing
    ? { ankle: ankle.worldPosition, rotation: ankle.worldRotation }
    : {
        ankle: AutoMovieEngineVector3.subtract(
          fixedSole,
          AutoMovieEngineQuaternion.rotateVector(rotation, sole),
        ),
        rotation,
      };
  const fixedBall: IAutoMovieVector3 | undefined = landing
    ? undefined
    : point(shown, ballSocket);
  const rocker: ((weight: number) => IRoll) | undefined = props.type === "landing"
    ? undefined
    : prepareRocker(body, side, flat, fixedBall!, angles, props.heel);
  const depth: number = props.type === "rebound"
    ? props.depth
    : props.depth === undefined
      ? 0.12 * body.measure.hipHeight
      : prepareHumanPostureShort(body)(props.depth)(
          prepareHipJoints(body)(posture.root, humanPostureHeading(posture), posture.joints.hips)[side],
          flat.ankle,
        );
  if (props.type !== "rebound") bound.above("depth", depth, 0, "m");
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const course: IRootCourse = props.type === "landing"
    ? prepareLandingCourse(posture.root, v0, start, end, depth, share)
    : preparePushCourse(
        posture.root,
        v0,
        props,
        depth,
        rocker!(1).placement.ankle.y - flat.ankle.y,
        share,
      );
  const swing: ReturnType<typeof prepareHumanFlightPushArms> = prepareHumanFlightPushArms(
    posture.joints,
    props.type === "takeoff" && props.arms,
  );
  const kneeOffset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shown[AutoMovieEngineBoneIndex[knee]]!.worldPosition,
    posture.root,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(
    body,
  );
  const channels: typeof HUMAN_CHANNEL_ORDER = HUMAN_CHANNEL_ORDER;
  const name: string = `flightOneFoot${takeoff ? "Takeoff" : landing ? "Landing" : "Support"}:${side}:${start}:${end}`;
  // A placed action can round its closing second past this local endpoint.
  // Hold the outgoing posture there so the next action reads its release.
  const exit: IAutoMovieMotionHumanPosture = sample(end);
  const past: IAutoMovieMotionHumanPosture = end === clockEnd ? exit : posture;
  let terminal: IAutoMoviePose | undefined;
  let compressed: IAutoMovieResolvedBones | undefined;
  for (const time of [start, course.bottom, end]) {
    // The ordinary limb fit already admits its exact reach before solving.
    terminal = resolve(read(time)).pose;
    const displayed: IAutoMovieResolvedBones = bonesAt(terminal);
    if (time === course.bottom) compressed = displayed;
    const pivot: boolean = !landing && time >= course.bottom;
    const socket: AutoMovieHumanoidSocket = pivot ? ballSocket : soleSocket;
    const fixed: IAutoMovieVector3 = pivot ? fixedBall! : fixedSole;
    const error: number = AutoMovieEngineVector3.distance(
      point(displayed, socket),
      fixed,
    );
    if (error > AutoMovieEngineFilmTolerance.SITE)
      throw refuse(socket, error, "the fitted support must keep its displayed contact");
    const toeClearance: number = point(displayed, toeSocket).y - height;
    if (toeClearance < -AutoMovieEngineFilmTolerance.RIGID)
      throw refuse(toeSocket, toeClearance, "the toe must articulate above the floor as the heel rises");
  }
  // The swing leg keeps its displayed angles, so its lowest world clearance
  // occurs exactly where the root reaches its deepest compression.
  for (const socket of freeSole) {
    const clearance: number = point(compressed!, socket).y - height;
    if (clearance <= AutoMovieEngineFilmTolerance.RIGID)
      throw refuse(socket, clearance, "the other leg must clear the support throughout compression");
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
  const support = { kind: "ground", height } as const;
  const plantEnd: number = landing ? end : course.bottom;
  return prepareHumanPart({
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

  function point(bones: IAutoMovieResolvedBones, socket: AutoMovieHumanoidSocket): IAutoMovieVector3 {
    const site = body.surfaces.sockets[socket];
    const from = bones[AutoMovieEngineBoneIndex[site.bone]]!;
    return AutoMovieEngineVector3.add(
      from.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(from.worldRotation, site.point),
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
    const roll: IRoll | undefined = !landing && t >= course.bottom
      ? rocker!(weight)
      : undefined;
    const placement: IAutoMovieMotionHumanFoot.IPlacement = roll?.placement ?? flat;
    const arms: IAutoMovieMotionHumanPosture["joints"] = swing(weight);
    const goal: IAutoMovieHumanLimbGoal = {
      point: placement.ankle,
      rotation: placement.rotation,
      bend: AutoMovieEngineVector3.add(root, kneeOffset),
      contact: roll?.offset ?? sole,
      planted: true,
      reach: "exact",
    };
    return {
      ...posture,
      root,
      joints: roll === undefined || weight === 0
        ? arms
        : { ...arms, [toes]: [roll.flexion, angles[1], angles[2]] },
      limbs: { [limb]: goal },
    };
  }
}

/** Bind the articulated ball pivot in the displayed foot frame. */
function prepareRocker(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: "left" | "right",
  flat: IAutoMovieMotionHumanFoot.IPlacement,
  target: IAutoMovieVector3,
  angles: readonly [number, number, number],
  heel: number,
): (weight: number) => IRoll {
  const toes: AutoMovieHumanoidBone = `${side}Toes`;
  // The surface's ball rides the rear foot directly below the toe joint.
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
  const mtp: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "mtp")();
  const hinge: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(mtp, ball);
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    prepareHumanFootOffset(body, side, "toe")(angles[0]),
    mtp,
  );
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(flat.rotation),
    UP,
  );
  const hingeHeight: number = AutoMovieEngineVector3.dot(up, hinge);
  const tipHeight: number = up.y * tip.y + up.z * tip.z;
  const tipForward: number = up.y * tip.z - up.z * tip.y;
  const tipRadius: number = Math.hypot(tipHeight, tipForward);
  const entryAngle: number = Math.atan2(tipHeight, Math.abs(tipForward));
  const bendSign: number = tipForward < 0 ? -1 : 1;
  const jointed: boolean =
    body.surfaces.sockets[side === "left" ? "toeLeft" : "toeRight"].bone === toes && tipRadius > 0;

  return (weight: number): IRoll => {
    if (weight === 0) return { placement: flat, flexion: angles[0], offset: ball };
    const pitch: number = weight * heel;
    const rotation = AutoMovieEngineQuaternion.multiply(
      flat.rotation,
      HUMAN_FOOT_ROTATION_PITCH(pitch),
    );
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      AutoMovieEngineQuaternion.rotateVector(rotation, ball),
    );
    // Counter-pitch keeps the toe's angle, but the raised heel also lowers
    // the toe hinge relative to the planted ball. Restore that height along
    // the toe tip's own arc. Posture assembly applies the actual joint range.
    const drop: number = hingeHeight - AutoMovieEngineQuaternion.rotateVector(rotation, hinge).y;
    const bend: number = jointed
      ? bendSign * (Math.asin(Math.max(-1, Math.min(1, (tipHeight + drop) / tipRadius))) - entryAngle)
      : 0;
    const flexion: number = jointed
      ? angles[0] + pitch + (bend * 180) / Math.PI
      : angles[0];
    return { placement: { ankle, rotation }, flexion, offset: ball };
  };
}

/** Prepare the same quintic compression and release for a still or moving entry. */
function preparePushCourse(
  root: IAutoMovieVector3,
  v0: IAutoMovieVector3,
  { start, pivot, end, velocity }: IOneFootTakeoff | IOneFootRebound,
  depth: number,
  rise: number,
  share: (ratio: number) => number,
): IRootCourse {
  const bearing: number = pivot - start;
  const pushing: number = end - pivot;
  const bound = AutoMovieMotionHumanRefusal.Bound;
  // These endpoint bounds keep the quintic's vertical derivative Bernstein
  // coefficients in the direction of travel.
  bound.within("incoming descent", -v0.y, 0, 2.5 * depth / bearing, "m/s");
  bound.within(
    "velocity.y",
    velocity.y,
    0,
    2.5 * (depth + rise) / pushing,
    "m/s",
    "minimum",
  );
  const mid: IAutoMovieVector3 = {
    x: (v0.x + velocity.x) / 2,
    y: 0,
    z: (v0.z + velocity.z) / 2,
  };
  const lowest: IAutoMovieVector3 = {
    ...AutoMovieEngineVector3.addScaled(root, AutoMovieEngineVector3.add(v0, mid), bearing / 2),
    y: root.y - depth,
  };
  const release: IAutoMovieVector3 = {
    ...AutoMovieEngineVector3.addScaled(lowest, AutoMovieEngineVector3.add(mid, velocity), pushing / 2),
    y: root.y + rise,
  };
  const compress: (t: number) => IAutoMovieVector3 = jumpPath.prepareJumpPath(
    root,
    v0,
    lowest,
    mid,
    bearing,
  );
  const push: (t: number) => IAutoMovieVector3 = jumpPath.prepareJumpPath(
    lowest,
    mid,
    release,
    velocity,
    pushing,
  );
  return {
    bottom: pivot,
    position: (t: number): IAutoMovieVector3 =>
      t >= pivot ? push(t - pivot) : compress(t - start),
    rock: (t: number): number => t >= pivot ? share((t - pivot) / pushing) : 0,
  };
}

/** Apply the existing cubic absorption profile along the incoming tangent. */
function prepareLandingCourse(
  root: IAutoMovieVector3,
  incoming: IAutoMovieVector3,
  start: number,
  end: number,
  depth: number,
  share: (ratio: number) => number,
): IRootCourse {
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    incoming,
    depth / -incoming.y,
  );
  const seconds: number = (3 * depth) / -incoming.y;
  const bottom: number = start + seconds;
  AutoMovieMotionHumanRefusal.Bound.above("end", end, bottom, "s");
  const lowest: IAutoMovieVector3 = AutoMovieEngineVector3.add(root, travel);
  const rise: number = end - bottom;
  return {
    bottom,
    position: (t: number): IAutoMovieVector3 =>
      t < bottom
        ? AutoMovieEngineVector3.addScaled(
            root,
            travel,
            1 - (1 - (t - start) / seconds) ** 3,
          )
        : { ...lowest, y: lowest.y + depth * share((t - bottom) / rise) },
    rock: (): number => 0,
  };
}

interface IRoll {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  flexion: number;
  offset: IAutoMovieVector3;
}

interface IRootCourse {
  bottom: number;
  position(t: number): IAutoMovieVector3;
  rock(t: number): number;
}

type IOneFootSupport = IOneFootTakeoff | IOneFootRebound | IOneFootLanding;

interface IOneFootWindow {
  start: number;
  end: number;
  clockEnd: number;
  side: "left" | "right";
  height: number;
}

interface IOneFootPush extends IOneFootWindow {
  pivot: number;
  depth: number;
  heel: number;
  velocity: IAutoMovieVector3;
}

interface IOneFootTakeoff extends IOneFootPush {
  type: "takeoff";
  arms: boolean;
}

interface IOneFootRebound extends IOneFootPush {
  type: "rebound";
}

interface IOneFootLanding extends IOneFootWindow {
  type: "landing";
  depth?: number;
  target?: IAutoMovieRigidTransform;
}

function refuse(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis,
    value,
    reason,
    fix: "stage the incoming flight over a reachable flat strike and clear the free leg",
  });
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const UP_LIMIT: number = Math.cos(
  AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180,
);
