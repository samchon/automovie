import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseCurve } from "../human-action/poseCurve";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { supportSocket } from "./supportSocket";

/** Transport the seat socket between standing and sitting while the feet stay planted. */
export function prepareSeating(
  input: ISupportInput,
  part: Extract<IHumanAction.Part, { type: "support" | "standUp" }>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { root, bones, joints, row, rig, times, end, entry } = input;
  const { performer, action, interval: { start } } = row;
  const fail = (kind: string, reason: string) => motionFailure("motion.seat", kind, action,
    "a level seat and two stationary plants", reason);
  const socket = rigSite(rig, bones, "seat");
  if (!socket || !rig.skeleton || !rig.resolve) return fail("reference", "Missing measured pelvis.");
  const world = Rigid.prepareCompose(root);
  const origin = world(socket).position;
  const rising = part.type === "standUp";
  const contacts: Reader.IContact[] = [];
  const pitch = [{ second: start, value: 0 }];
  let from: number, to: number, destination = origin;
  if (rising) {
    const prior = entry.find((c) => c.part === "seat" && c.kind === "seat");
    if (!prior || row.entryBase !== "seated") return fail("base", "The pelvis has no entered seat.");
    if (part.props.push === "armrests" || (part.props.to && part.props.to !== "front"))
      return fail("service", "An armrest push or pivot needs linked stations.");
    from = times.get(part.props.times.seatOff) ?? NaN;
    to = times.get(part.props.times.standing) ?? NaN;
    contacts.push({ ...prior, action, start, end: from });
    // Reverse the seated transition's knee-height forward lean (Janssen,
    // Bussmann and Stam 2002, Phys Ther 82:866, AutoMovieMotionHumanBase.sitDown).
    if (from > start) pitch.push({ second: from, value: 35 * Q.DEG2RAD });
  } else {
    const list = part.props.contacts;
    const pelvis = list?.find((c) => c.effector.type === "pelvis");
    const target = pelvis?.target;
    if (!list || list.length !== 3 || !pelvis || pelvis.end || !target || !("type" in target) ||
        target.type !== "seat" || target.contacts?.length || part.props.flights?.length ||
        part.props.selfContacts?.length || list.some((c) => c.load || c.friction !== undefined || c.strideFor ||
          (c !== pelvis && (c.effector.type !== "foot" || c.start || c.end || c.target || c.effector.point))))
      return fail("service", "The seat has additional transfers or linked contacts.");
    const station = input.station(target);
    if (!station) return fail("reference", "Missing stationary target for seat.");
    if (Q.angle(root.rotation, station.frame.rotation) > Film.FILM_SITE_ATTITUDE * Q.DEG2RAD)
      return fail("contact", "The feet must face the seat heading before sitting.");
    from = start;
    to = pelvis.start === undefined ? start : times.get(pelvis.start) ?? NaN;
    destination = station.frame.position;
    contacts.push({ performer, action, start: to, end, part: "seat", kind: "seat",
      counterpart: null, support: station.support });
    for (const key of part.props.keys ?? []) {
      const second = times.get(key.time);
      const p = key.posture;
      if (p === "entered" || !("joints" in p) || Object.keys(p.joints).length || p.yaw || p.roll ||
          typeof p.pitch !== "number" || !second || !(second > pitch.at(-1)!.second && second < to))
        return fail("service", "The seated posture needs an independent joint fit.");
      pitch.push({ second, value: p.pitch * Q.DEG2RAD });
    }
  }
  if (!(start <= from && from < to && to <= end)) return fail("timing", "Invalid seat transition interval.");
  pitch.push({ second: to, value: 0 });
  const rest = Sampling.prepareMinimumJerk();
  const angle = poseCurve(pitch, rest);
  const flex = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const axis = Q.rotateVector(root.rotation, { x: 1, y: 0, z: 0 });
  const neutral = rising ? rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] }) : bones;
  const limbs: ITravelPose["limbs"] = {};
  const pose = { skeleton: rig.skeleton.id, root: null, joints: [...joints] };
  const final = new Map(joints.map((joint) => [joint.bone, joint]));
  for (const side of ["left", "right"] as const) {
    const foot = `${side}Foot` as const;
    const limb = `${side}Leg` as const;
    const sole = supportSocket(rig, bones, foot, side === "left" ? "soleLeft" : "soleRight");
    const ankle = rigSite(rig, bones, foot), straight = rigSite(rig, neutral, foot);
    const knee = bones[Index[`${side}LowerLeg`]];
    const fit = prepareLimbFit(rig, limb);
    if (!sole || !ankle || !straight || !knee || !fit) return fail("reference", "Missing planted leg.");
    const goal = world(ankle);
    const prior = entry.find((c) => c.part === foot && c.kind === "plant");
    if (rising) {
      if (!prior) return fail("contact", "Rise requires both feet planted.");
      const target = V.add(goal.position, Q.rotateVector(root.rotation, V.subtract(socket.position, straight.position)));
      if (side === "left") destination = target;
      else if (V.distance(target, destination) > Film.FILM_SITE) return fail("contact", "The feet require a step.");
    } else if (!part.props.contacts?.some((c) => c.effector.type === "foot" && c.effector.side === side))
      return fail("contact", "The seat needs both planted feet.");
    contacts.push({ performer, action, start, end, part: foot, kind: "plant", counterpart: null,
      support: prior?.support ?? { kind: "ground", height: Rigid.preparePoint(goal)(sole.position).y },
      socket: { type: "point", point: sole.position } });
    const bend = Rigid.preparePoint(root)(V.add(knee.worldPosition,
      { x: 0, y: 0, z: V.distance(knee.worldPosition, ankle.position) }));
    const plant = { point: goal.position, rotation: goal.rotation, bend, reach: "exact" as const,
      contact: sole.position, planted: true };
    const landed: Frame = { rotation: root.rotation,
      position: V.subtract(destination, Q.rotateVector(root.rotation, socket.position)) };
    const solved = fit(landed, pose, bones, plant, action);
    if (!solved.success) return { ...solved, value: null };
    for (const joint of solved.value.pose.joints) if (joint.bone.startsWith(side)) final.set(joint.bone, joint);
    limbs[limb] = plant;
  }
  const landed = [...final.values()];
  const delta = V.subtract(destination, origin);
  const interpolate = V.prepareLerp(origin, destination);
  function at(second: number, left: boolean): ITravelPose {
    const u = Math.max(0, Math.min(1, (second - from) / (to - from)));
    const a = angle.at(second, left);
    const rotation = Q.multiply(root.rotation, flex(a.value));
    const arm = Q.rotateVector(rotation, socket!.position);
    const position = V.subtract(interpolate(rest.share(u)), arm);
    const angularVelocity = V.scale(axis, a.rate);
    const velocity = V.subtract(V.scale(delta, rest.rate(u) / (to - from)), V.cross(angularVelocity, arm));
    return { root: { position, rotation }, velocity, angularVelocity, limbs, joints: second >= to ? landed : joints };
  }
  return { success: true, value: { contacts, footfalls: [], at,
    knots: [...new Set([...pitch.map((key) => key.second), end])] } };
}
