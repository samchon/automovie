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
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_CHANNEL_ORDER } from "../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanFlightIncoming } from "../airborne-motion/prepareHumanFlightIncoming";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { UP } from "../reference-frames/UP";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import type { IOneFootRoll } from "./IOneFootRoll";
import type { IOneFootRootCourse } from "./IOneFootRootCourse";
import type { IOneFootSupport } from "./IOneFootSupport";
import { ONE_FOOT_UP_LIMIT } from "./ONE_FOOT_UP_LIMIT";
import { oneFootReachRefusal } from "./oneFootReachRefusal";
import { prepareHumanFlightPushArms } from "./prepareHumanFlightPushArms";
import { prepareHumanFootOffset } from "./prepareHumanFootOffset";
import { prepareHumanPostureShort } from "./prepareHumanPostureShort";
import { prepareOneFootLandingCourse } from "./prepareOneFootLandingCourse";
import { prepareOneFootPushCourse } from "./prepareOneFootPushCourse";
import { prepareOneFootRocker } from "./prepareOneFootRocker";

/** Prepare a single displayed support through absorption or ball-pivot push. */
export function prepareHumanFlightOneFootSupport(
  context: IAutoMovieMotionHumanActionContext,
  props: IOneFootSupport,
): IAutoMovieMotionHumanPreparedPart {
  const { start, end, clockEnd, side, height }: IOneFootSupport = props;
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const bound: typeof AutoMovieMotionHumanRefusal.Bound =
    AutoMovieMotionHumanRefusal.Bound;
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
    throw oneFootReachRefusal("start", start, "touchdown needs a descending displayed approach");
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
  const ankle: IAutoMovieResolvedBone = shown[AutoMovieEngineBoneIndex[foot]]!;
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    ankle.worldRotation,
    UP,
  );
  if (up.y < ONE_FOOT_UP_LIMIT)
    throw oneFootReachRefusal("support", up.y, "the bearing foot must arrive level");
  for (const socket of plate) {
    const clearance: number = point(shown, socket).y - height;
    if (Math.abs(clearance) > AutoMovieEngineFilmTolerance.SITE)
      throw oneFootReachRefusal(socket, clearance, "the displayed foot must arrive on its declared plane");
  }

  const toe: IAutoMovieJointPose | undefined = admitted.joints.find(
    (joint: IAutoMovieJointPose): boolean => joint.bone === toes,
  );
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
    AutoMovieEngineQuaternion.rotateVector(target.rotation, UP).y < ONE_FOOT_UP_LIMIT
  ))
    throw oneFootReachRefusal("target", target.position, "the displayed sole must meet its fixed, level landing target");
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
  const rocker: ((weight: number) => IOneFootRoll) | undefined = props.type === "landing"
    ? undefined
    : prepareOneFootRocker(body, side, flat, fixedBall!, angles, props.heel);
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
  const course: IOneFootRootCourse = props.type === "landing"
    ? prepareOneFootLandingCourse(posture.root, v0, start, end, depth, share)
    : prepareOneFootPushCourse(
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
      throw oneFootReachRefusal(socket, error, "the fitted support must keep its displayed contact");
    const toeClearance: number = point(displayed, toeSocket).y - height;
    if (toeClearance < -AutoMovieEngineFilmTolerance.RIGID)
      throw oneFootReachRefusal(toeSocket, toeClearance, "the toe must articulate above the floor as the heel rises");
  }
  // The swing leg keeps its displayed angles, so its lowest world clearance
  // occurs exactly where the root reaches its deepest compression.
  for (const socket of freeSole) {
    const clearance: number = point(compressed!, socket).y - height;
    if (clearance <= AutoMovieEngineFilmTolerance.RIGID)
      throw oneFootReachRefusal(socket, clearance, "the other leg must clear the support throughout compression");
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
  const support: IAutoMovieMotionHumanContactWindowGround = {
    kind: "ground",
    height,
  };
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
    const site: IAutoMovieMotionHumanBody["surfaces"]["sockets"][AutoMovieHumanoidSocket] =
      body.surfaces.sockets[socket];
    const from: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[site.bone]]!;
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
    const roll: IOneFootRoll | undefined = !landing && t >= course.bottom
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
