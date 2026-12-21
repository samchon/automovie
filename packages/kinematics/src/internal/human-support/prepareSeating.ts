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
import { supportBalance } from "./supportBalance";
import { supportSocket } from "./supportSocket";
import { supportPosture } from "./supportPosture";

/** Transport the seat socket between standing and sitting while the feet stay planted. */
export function prepareSeating(
  input: ISupportInput,
  part: Extract<IHumanAction.Part, { type: "support" | "standUp" | "scoot" }>,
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
  const shifting = part.type === "scoot";
  const contacts: Reader.IContact[] = [];
  const pitch = [{ second: start, value: 0 }];
  let requested: ReturnType<typeof supportPosture>;
  let from: number, to: number, destination = origin;
  if (rising || shifting) {
    const prior = entry.find((c) => c.part === "seat" && c.kind === "seat");
    if (!prior || row.entryBase !== "seated") return fail("base", "The pelvis has no entered seat.");
    if (rising && (part.props.push === "armrests" || (part.props.to && part.props.to !== "front")))
      return fail("service", "An armrest push or pivot needs linked stations.");
    from = times.get(part.props.times.seatOff) ?? NaN;
    to = times.get(rising ? part.props.times.standing : part.props.times.seatContact) ?? NaN;
    contacts.push({ ...prior, action, start, end: from });
    if (shifting) {
      const offset = part.props.side === "left" ? part.props.by : -part.props.by;
      destination = V.add(origin, Q.rotateVector(root.rotation, { x: offset, y: 0, z: 0 }));
      if (!Number.isFinite(V.length(destination))) return fail("range", "Invalid lateral travel.");
      const support = prior.support;
      contacts.push({ ...prior, action, start: to, end,
        support: support?.kind === "ground" && support.frame
          ? { ...support, frame: { ...support.frame, position: destination } } : support });
    }
    // Use measured mass and support when available. A rig with no mass
    // distribution supplies no equilibrium constraint on the trunk.
    if (from > start) {
      const footPoints: Frame["position"][] = [];
      for (const s of ["left", "right"] as const) {
        const suffix = s === "left" ? "Left" : "Right";
        for (const p of ["heel", "ball", "toe"]) {
          const site = rigSite(rig, bones, p + suffix);
          if (site) footPoints.push(world(site).position);
        }
      }
      let lean = 0;
      if (footPoints.length >= 3 && (rig.segments ?? rig.profile)?.segments.length) {
        const flexQ = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
        const spineList = (["spine", "chest"] as const).flatMap((bone) => rig.parents.has(bone)
          ? [{ joint: joints.find((j) => j.bone === bone) ?? { bone, flexion: 0, abduction: 0, twist: 0 },
            share: bone === "spine" ? 0.28 : 0.08 }] : []);
        const pelvicShare = 1 - spineList.reduce((sum, item) => sum + item.share, 0);
        const outsideAt = (deg: number): number => {
          const rot = Q.multiply(root.rotation, flexQ(deg * pelvicShare));
          const pos = V.subtract(origin, Q.rotateVector(rot, socket.position));
          const posedJoints = deg === 0 ? [...joints] : [
            ...joints.filter((j) => j.bone !== "spine" && j.bone !== "chest"),
            ...spineList.map(({ joint, share }) => ({ ...joint, flexion: (joint.flexion ?? 0) + share * deg })),
          ];
          const posedBones = rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: posedJoints });
          return supportBalance(rig, { position: pos, rotation: rot }, posedBones, footPoints) ?? Infinity;
        };
        if (outsideAt(0) <= Film.FILM_REFINEMENT) {
          lean = 0;
        } else {
          let lo = 0, hi = 60;
          if (outsideAt(hi) <= Film.FILM_REFINEMENT) {
            for (let it = 0; it < 12; ++it) {
              const mid = (lo + hi) / 2;
              if (outsideAt(mid) > Film.FILM_REFINEMENT) lo = mid;
              else hi = mid;
            }
            lean = hi;
          }
        }
      }
      if (lean > 0) pitch.push({ second: from, value: lean });
    }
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
      if (second !== undefined && second > to && second <= end && p !== "entered" && !requested) {
        requested = supportPosture(key, new Map(), rig.parents, rig);
        if (!requested || requested.pitch || requested.roll || requested.yaw)
          return fail("service", "A tilted resting pose needs a separate seat fit.");
        continue;
      }
      if (p === "entered" || !("joints" in p) || Object.keys(p.joints).length || p.yaw || p.roll ||
          typeof p.pitch !== "number" || !second || !(second > pitch.at(-1)!.second && second < to))
        return fail("service", "The seated posture needs an independent joint fit.");
      pitch.push({ second, value: p.pitch });
    }
  }
  if (!(start <= from && from < to && to <= end)) return fail("timing", "Invalid seat transition interval.");
  const settle = shifting ? end : !rising && pitch.length > 1
    ? Math.min(end, ...row.instants.map((i) => i.filmSecond).filter((s) => s > to)) : to;
  // Keep the centre forward until the seat takes the load. Releasing
  // the lean before touchdown pulls the capture point behind the heels.
  if (to < settle) pitch.push({ second: to, value: pitch.at(-1)!.value });
  pitch.push({ second: settle, value: 0 });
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
    if ((rising || shifting) && !prior) return fail("contact", "Seat transfer requires both feet planted.");
    if (rising) {
      if (!prior) return fail("contact", "Rise requires both feet planted.");
      const target = V.add(goal.position, Q.rotateVector(root.rotation, V.subtract(socket.position, straight.position)));
      if (side === "left") destination = target;
      else if (V.distance(target, destination) > Film.FILM_SITE) return fail("contact", "The feet require a step.");
    } else if (!shifting && !part.props.contacts?.some((c) => c.effector.type === "foot" && c.effector.side === side))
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
  // A stated rest posture is a constraint on the two planted solves.
  // Overwriting their angles here would move the soles off station.
  if (requested) for (const joint of landed) {
    const axes = requested.joints[joint.bone];
    if (!axes) continue;
    if (Math.max(...axes.map((value, i) =>
      Math.abs((value ?? 0) - ([joint.flexion, joint.abduction, joint.twist][i] ?? 0)))) > Film.FILM_REFINEMENT_ANGLE)
      return fail("contact", "The planted feet cannot reach the stated rest posture.");
  }
  if (requested && Object.keys(requested.joints).some((bone) => !landed.some((j) => j.bone === bone)))
    return fail("service", "The stated joint has no seated solution.");
  const delta = V.subtract(destination, origin);
  // Rearward travel counters the forward lean while the vertical drop
  // continues to touchdown. Minimize the squared departures from both
  // timing profiles by taking their mean in the horizontal plane.
  const retreat = !rising && !shifting && pitch.length > 2 ? pitch[1]!.second : to;
  const across = { x: delta.x, y: 0, z: delta.z };
  // Esola et al. 1996, Spine 21:71, as in prepareTrunk. The pelvis
  // supplies 64% of forward flexion, lumbar and thoracic joints the rest.
  const spine = (["spine", "chest"] as const).flatMap((bone) => rig.parents.has(bone)
    ? [{ joint: final.get(bone) ?? { bone, flexion: 0, abduction: 0, twist: 0 },
      share: bone === "spine" ? 0.28 : 0.08 }] : []);
  const pelvic = 1 - spine.reduce((sum, item) => sum + item.share, 0);
  function at(second: number, left: boolean): ITravelPose {
    const u = Math.max(0, Math.min(1, (second - from) / (to - from)));
    const a = angle.at(second, left);
    const rotation = Q.multiply(root.rotation, flex(a.value * pelvic));
    const arm = Q.rotateVector(rotation, socket!.position);
    const v = Math.max(0, Math.min(1, (second - from) / (retreat - from)));
    const seat = V.addScaled(origin, delta, rest.share(u));
    // Lift clear of the contact tolerance and return at rest. The two
    // minimum-jerk halves meet at the midpoint of the free interval.
    const lift = shifting ? 2 * Math.min(u, 1 - u) : 0;
    seat.y += Film.FILM_SITE * rest.share(lift);
    const position = V.subtract(V.addScaled(seat, across, (rest.share(v) - rest.share(u)) / 2), arm);
    const angularVelocity = V.scale(axis, a.rate * pelvic * Q.DEG2RAD);
    const rate = rest.rate(u) / (to - from);
    const speed = V.addScaled(V.scale(delta, rate), across, (rest.rate(v) / (retreat - from) - rate) / 2);
    speed.y += Film.FILM_SITE * rest.rate(lift) * (u < 0.5 ? 2 : -2) / (to - from);
    const velocity = V.subtract(speed, V.cross(angularVelocity, arm));
    const base = second >= to ? landed : joints;
    return { root: { position, rotation }, velocity, angularVelocity, limbs, joints: a.value === 0 ? base :
      [...base.filter((j) => j.bone !== "spine" && j.bone !== "chest"), ...spine.map(({ joint, share }) =>
        ({ ...joint, flexion: (joint.flexion ?? 0) + share * a.value }))] };
  }
  return { success: true, value: { contacts, footfalls: [], at,
    knots: [...new Set([...pitch.map((key) => key.second), from, to, end,
      ...(shifting ? [from + (to - from) / 2] : [])])].sort((a, b) => a - b) } };
}
