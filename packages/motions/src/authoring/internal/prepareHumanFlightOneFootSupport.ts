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
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareJumpPath } from "../../compose/airborne/jumpPath";
import { HUMAN_CHANNEL_ORDER } from "../../compose/internal/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAdmitHumanLimbReach } from "../../posture/internal/admitHumanLimbGoal";
import { prepareAssembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareHumanFlightIncoming } from "./prepareHumanFlightIncoming";

/** Prepare a moving flat-foot strike, compression and ball-pivot push. */
export function prepareHumanFlightOneFootSupport(
  context: IAutoMovieMotionHumanActionContext,
  props: IOneFootSupport,
): IAutoMovieMotionHumanPreparedPart {
  const { start, pivot, end, clockEnd, side, depth, heel, velocity, height }: IOneFootSupport = props;
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const bound = AutoMovieMotionHumanRefusal.Bound;
  bound.within("start", start, 0, clockEnd, "s");
  bound.within("pivot", pivot, start, clockEnd, "s", "both");
  bound.within("end", end, pivot, clockEnd, "s", "minimum");
  bound.above("depth", depth, 0, "m");
  bound.within("heel", heel, 0, 45, "deg", "minimum");
  bound.above("velocity.y", velocity.y, 0, "m/s");
  const incoming: ReturnType<typeof prepareHumanFlightIncoming> = prepareHumanFlightIncoming(context, start);
  const posture: IAutoMovieMotionHumanPosture = incoming.posture;
  if (incoming.motion === undefined && entry.base.kind !== "airborne")
    throw refuse("start", start, "touchdown needs a descending displayed approach");
  const v0: IAutoMovieVector3 = incoming.motion?.((pose): IAutoMovieVector3 => pose.root) ?? entry.velocity.linear;
  bound.above("incoming descent", -v0.y, 0, "m/s");

  const foot: AutoMovieHumanoidBone = `${side}Foot`;
  const toes: AutoMovieHumanoidBone = `${side}Toes`;
  const knee: AutoMovieHumanoidBone = `${side}LowerLeg`;
  const limb: AutoMovieHumanLimb = `${side}Leg`;
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const free: "Left" | "Right" = side === "left" ? "Right" : "Left";
  const soleSocket: AutoMovieHumanoidSocket = `sole${suffix}`;
  const ballSocket: AutoMovieHumanoidSocket = `ball${suffix}`;
  const plate: readonly AutoMovieHumanoidSocket[] = [`heel${suffix}`, soleSocket, ballSocket];
  const toeSocket: AutoMovieHumanoidSocket = `toe${suffix}`;
  const freeSole: readonly AutoMovieHumanoidSocket[] = [`heel${free}`, `ball${free}`, `toe${free}`];
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(body);
  const bonesAt: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    foot, knee, ...[...plate, toeSocket, ...freeSole].map((socket) => body.surfaces.sockets[socket].bone),
  ]);
  const shown: IAutoMovieResolvedBones = bonesAt(assemble(posture).pose);
  const ankle = shown[AutoMovieEngineBoneIndex[foot]]!;
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(ankle.worldRotation, UP);
  if (up.y < Math.cos(AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180))
    throw refuse("support", up.y, "the bearing foot must arrive level");
  for (const socket of plate) {
    const clearance: number = point(shown, socket).y - height;
    if (Math.abs(clearance) > AutoMovieEngineFilmTolerance.SITE)
      throw refuse(socket, clearance, "the displayed foot must arrive on its declared plane");
  }

  const angles: readonly [number, number, number] = posture.joints[toes] ?? [0, 0, 0];
  const sole: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "sole")(angles[0]);
  const ballAt: ReturnType<typeof prepareHumanFootOffset> = prepareHumanFootOffset(body, side, "ball");
  const ball: IAutoMovieVector3 = ballAt(angles[0]);
  const target: IAutoMovieVector3 = point(shown, ballSocket);
  const flat: IAutoMovieMotionHumanFoot.IPlacement = { ankle: ankle.worldPosition, rotation: ankle.worldRotation };
  const turn: ReturnType<ReturnType<typeof prepareHumanFootPivot>> =
    prepareHumanFootPivot(body, side, "ball")(target, humanFootHeading(flat.rotation), angles[0]);
  const extension: number = (body.projection.values(toes, angles[0] + heel, angles[1], angles[2]).flexion ?? 0) - angles[0];
  const rise: number = roll(1).placement.ankle.y - flat.ankle.y;
  const bearing: number = pivot - start;
  const pushing: number = end - pivot;
  // As in the two-foot push, these endpoint limits keep the quintic's vertical
  // derivative Bernstein coefficients in the direction of travel.
  bound.within("incoming descent", -v0.y, 0, 2.5 * depth / bearing, "m/s", "minimum");
  bound.within("velocity.y", velocity.y, 0, 2.5 * (depth + rise) / pushing, "m/s", "minimum");
  const mid: IAutoMovieVector3 = { x: (v0.x + velocity.x) / 2, y: 0, z: (v0.z + velocity.z) / 2 };
  const lowest: IAutoMovieVector3 = {
    ...AutoMovieEngineVector3.addScaled(posture.root, AutoMovieEngineVector3.add(v0, mid), bearing / 2),
    y: posture.root.y - depth,
  };
  const release: IAutoMovieVector3 = {
    ...AutoMovieEngineVector3.addScaled(lowest, AutoMovieEngineVector3.add(mid, velocity), pushing / 2),
    y: posture.root.y + rise,
  };
  const compress: (t: number) => IAutoMovieVector3 = prepareJumpPath(posture.root, v0, lowest, mid, bearing);
  const push: (t: number) => IAutoMovieVector3 = prepareJumpPath(lowest, mid, release, velocity, pushing);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const kneeOffset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(shown[AutoMovieEngineBoneIndex[knee]]!.worldPosition, posture.root);
  const admit: ReturnType<typeof prepareAdmitHumanLimbReach> = prepareAdmitHumanLimbReach(body, limb);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(body);
  const channels: typeof HUMAN_CHANNEL_ORDER = HUMAN_CHANNEL_ORDER;
  const name: string = `flightOneFootSupport:${side}:${start}:${end}`;
  let terminal: IAutoMoviePose | undefined;
  for (const time of [start, pivot, end]) {
    const key: IAutoMovieMotionHumanPosture = read(time);
    admit(assemble({ ...key, limbs: {} }).pose, key.limbs[limb]!);
    terminal = resolve(key).pose;
    const displayed: IAutoMovieResolvedBones = bonesAt(terminal);
    const socket: AutoMovieHumanoidSocket = time < pivot ? soleSocket : ballSocket;
    const error: number = AutoMovieEngineVector3.distance(point(displayed, socket), point(shown, socket));
    if (error > AutoMovieEngineFilmTolerance.SITE)
      throw refuse(socket, error, "the fitted support must keep its displayed contact through the push");
    const toeClearance: number = point(displayed, toeSocket).y - height;
    if (toeClearance < -AutoMovieEngineFilmTolerance.RIGID)
      throw refuse(toeSocket, toeClearance, "the toe must articulate above the floor as the heel rises");
  }
  // The swing leg keeps its displayed angles, so its lowest world clearance
  // occurs exactly where the root reaches its deepest compression.
  const deep: IAutoMovieResolvedBones = bonesAt(assemble({ ...posture, root: lowest }).pose);
  for (const socket of freeSole) {
    const clearance: number = point(deep, socket).y - height;
    if (clearance <= AutoMovieEngineFilmTolerance.RIGID)
      throw refuse(socket, clearance, "the other leg must clear the support throughout compression");
  }
  const tracks: IAutoMovieMotionHumanPreparedPart["tracks"][number][] = [
    { type: "posture", name, slot: 0, start, end, over: true, channels, driven: channels, read },
    { type: "goals", of: name, slot: 0, start, end },
  ];
  if (end < clockEnd) {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
    for (const { bone, flexion, abduction, twist } of terminal!.joints)
      joints[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
    const lifted: IAutoMovieMotionHumanPosture = { ...posture, root: release, joints, limbs: {} };
    tracks.push({
      type: "posture", name: `${name}:released`, slot: 0, start: end, end: clockEnd,
      over: false, channels, driven: channels, read: (): IAutoMovieMotionHumanPosture => lifted,
    });
  }
  const support = { kind: "ground", height } as const;
  return prepareHumanPart({
    tracks,
    contacts: [
      { part: foot, kind: "plant", socket: { type: "point", point: sole }, start: start / clockEnd, end: pivot / clockEnd, support },
      { part: foot, kind: "pivot", socket: "ball", start: pivot / clockEnd, end: end / clockEnd, support },
    ],
    events: [{ name: "touchdown", time: start }, { name: "ballPivot", time: pivot }, { name: "takeoff", time: end }],
    ...(end === clockEnd ? { ends: { kind: "airborne" } } : {}),
  });

  function point(bones: IAutoMovieResolvedBones, socket: AutoMovieHumanoidSocket): IAutoMovieVector3 {
    const site = body.surfaces.sockets[socket];
    const from = bones[AutoMovieEngineBoneIndex[site.bone]]!;
    return AutoMovieEngineVector3.add(from.worldPosition, AutoMovieEngineQuaternion.rotateVector(from.worldRotation, site.point));
  }

  function read(t: number): IAutoMovieMotionHumanPosture {
    if (t < start || t > end) return posture;
    const rocking: boolean = t >= pivot;
    const root: IAutoMovieVector3 = rocking ? push(t - pivot) : compress(t - start);
    const weight: number = rocking ? share((t - pivot) / pushing) : 0;
    const { placement, flexion, offset }: IRoll = roll(weight);
    const goal: IAutoMovieHumanLimbGoal = {
      point: placement.ankle, rotation: placement.rotation,
      bend: AutoMovieEngineVector3.add(root, kneeOffset),
      contact: rocking ? offset : sole, planted: true, reach: "exact",
    };
    return { ...posture, root, joints: weight === 0 ? posture.joints : { ...posture.joints, [toes]: [flexion, angles[1], angles[2]] }, limbs: { [limb]: goal } };
  }

  function roll(weight: number): IRoll {
    if (weight === 0) return { placement: flat, flexion: angles[0], offset: ball };
    const flexion: number = angles[0] + weight * extension;
    const offset: IAutoMovieVector3 = ballAt(flexion);
    const rigid: IAutoMovieMotionHumanFoot.IPlacement = turn(-weight * heel);
    // The ball can follow the articulated toe bone. Compensate only the
    // change in its local offset so it still pivots on the same surface point.
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.add(rigid.ankle,
      AutoMovieEngineQuaternion.rotateVector(rigid.rotation, AutoMovieEngineVector3.subtract(ball, offset)));
    return { placement: { ankle, rotation: rigid.rotation }, flexion, offset };
  }
}

interface IRoll {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  flexion: number;
  offset: IAutoMovieVector3;
}

interface IOneFootSupport {
  start: number;
  pivot: number;
  end: number;
  clockEnd: number;
  side: "left" | "right";
  depth: number;
  heel: number;
  velocity: IAutoMovieVector3;
  height: number;
}

function refuse(axis: string, value: number, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach", axis, value, reason,
    fix: "stage the incoming flight over a reachable flat strike and clear the free leg",
  });
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
