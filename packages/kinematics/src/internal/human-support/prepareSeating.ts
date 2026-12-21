import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  IAutoMoviePose,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { capturePoint } from "../audit/capturePoint";
import type { IHumanAction } from "../human-action/IHumanAction";
import { poseCurve } from "../human-action/poseCurve";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { FOOT_BEARING } from "./FOOT_BEARING";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { supportCentre } from "./supportCentre";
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
  let carried: ((second: number, left: boolean) => Frame) | undefined;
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
    carried = station.carried;
    destination = carried && Number.isFinite(to) ? carried(to, false).position : station.frame.position;
    contacts.push({ performer, action, start: to, end, part: "seat", kind: "seat",
      counterpart: null, support: station.support, material: station.material });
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
  const axis = Q.rotateVector(root.rotation, { x: 1, y: 0, z: 0 });
  const neutral = rising ? rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] }) : bones;
  const limbs: ITravelPose["limbs"] = {};
  const pose = { skeleton: rig.skeleton.id, root: null, joints: [...joints] };
  type Fit = NonNullable<ReturnType<typeof prepareLimbFit>>;
  const plants: ((frame: Frame, pose: IAutoMoviePose, bones: ISupportInput["bones"]) => ReturnType<Fit>)[] = [];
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
    if (part.type === "support") {
      const thigh = bones[Index[`${side}UpperLeg`]];
      if (!thigh) return fail("reference", "Missing hip for the planted leg.");
      const reach = V.distance(thigh.worldPosition, knee.worldPosition) +
        V.distance(knee.worldPosition, ankle.position);
      const chord = V.distance(Rigid.preparePoint(landed)(thigh.worldPosition), goal.position);
      if (chord > reach + Film.FILM_SITE)
        return motionFailure("motion.seat", "reach", chord, "a seat within the planted leg span",
          `The ${side} ankle is ${chord} m from the seated hip with a leg span of ${reach} m.`,
          ["props", "contacts", part.props.contacts!.findIndex((c) => c.effector.type === "pelvis"), "target"]);
    }
    const solved = fit(landed, pose, bones, plant, action);
    if (!solved.success) return { ...solved, value: null };
    for (const joint of solved.value.pose.joints) if (joint.bone.startsWith(side)) final.set(joint.bone, joint);
    plants.push((frame, candidate, resolved) => fit(frame, candidate, resolved, plant, action));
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
  // Esola et al. 1996, Spine 21:71, as in prepareTrunk. The pelvis
  // supplies 64% of forward flexion, lumbar and thoracic joints the rest.
  const spine = (["spine", "chest"] as const).flatMap((bone) => rig.parents.has(bone)
    ? [{ joint: final.get(bone) ?? { bone, flexion: 0, abduction: 0, twist: 0 },
      share: bone === "spine" ? 0.28 : 0.08 }] : []);
  const spinal = spine.reduce((sum, item) => sum + item.share, 0);
  let pelvic = 1 - spinal;
  const rest = Sampling.prepareMinimumJerk();
  const flex = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  if ((rising || shifting) && from > start && (rig.segments ?? rig.profile)?.segments.length) {
    const soles = ["heelLeft", "ballLeft", "toeLeft", "heelRight", "ballRight", "toeRight"].flatMap((name) => {
      const site = rigSite(rig, bones, name);
      return site ? [world(site).position] : [];
    });
    const floor = Math.min(...soles.map((p) => p.y));
    const points = soles.filter((point) => point.y - floor <= FOOT_BEARING);
    if (points.length < 3) return fail("reference", "Missing footprint for the transfer of weight.");
    // Evaluate the same planted legs used during playback. Tilting the
    // entire entered body would rotate both feet about the seat.
    let hipLimit = Infinity;
    const centre = (degrees: number, fitted = false) => {
      const hips = Math.min(degrees * pelvic, hipLimit);
      const back = fitted ? degrees : spinal ? (degrees - hips) / spinal : 0;
      const rotation = Q.multiply(root.rotation, flex(hips));
      const frame = { position: V.subtract(origin, Q.rotateVector(rotation, socket.position)), rotation };
      let candidate: IAutoMoviePose = { ...pose, joints: [
        ...joints.filter((j) => j.bone !== "spine" && j.bone !== "chest"),
        ...spine.map(({ joint, share }) => ({ ...joint, flexion: (joint.flexion ?? 0) + share * back })),
      ] };
      let resolved = rig.resolve!(candidate);
      for (const place of plants) {
        const fitted = place(frame, candidate, resolved);
        if (!fitted.success) return undefined;
        candidate = fitted.value.pose;
        resolved = fitted.value.bones;
      }
      return supportCentre(rig, frame, resolved);
    };
    const hull = Geometry.prepareConvexHull2D()(points);
    const distanceToFeet = Geometry.preparePointHullDistance(hull);
    const outside = (degrees: number) => {
      const c = centre(degrees);
      return c ? distanceToFeet(c) : Infinity;
    };
    if (outside(0) > 0) {
      // Stop at horizontal or the first spinal limit. Fit the hips under
      // the ankle constraints since their available travel changes with tilt.
      let backLimit = Infinity;
      for (const { joint, share } of spine) {
        const item = rig.skeleton.bones.find((b) => b.bone === joint.bone);
        const range = (item?.constraint ?? (rig.human ? Rom[joint.bone] : undefined))?.flexion;
        if (range) backLimit = Math.min(backLimit, (range.max - (joint.flexion ?? 0)) / share);
      }
      let limit = Math.min(90, backLimit);
      let lo = 0, hi = limit;
      // The centre crosses the footprint before an excessive lean can
      // take it beyond the toes. Bracket the first crossing from upright.
      const radius = Math.max(Film.FILM_SITE, rig.stature ?? V.length(socket.position));
      const step = 2 * Math.acos(1 - Film.FILM_SITE / radius) / Q.DEG2RAD;
      if (!(step > 0)) return fail("range", "The seated lean has no representable angular increment.");
      while (lo < limit) {
        hi = Math.min(limit, lo + step);
        let distance = outside(hi);
        // The hip can reach its limit between probes. Recover the last
        // feasible plant before concluding that the weight cannot shift.
        if (!Number.isFinite(distance)) {
          let lower = lo, upper = hi;
          while (upper - lower > Film.FILM_REFINEMENT_ANGLE) {
            const mid = (lower + upper) / 2;
            const trial = outside(mid);
            if (!Number.isFinite(trial)) upper = mid;
            else { lower = mid; distance = trial; }
          }
          hi = lower;
          if (distance !== 0) {
            // The measured hip limit constrains pelvic motion only.
            // Transfer the remaining inclination to the available
            // spinal joints in their original proportion.
            if (!(spinal > 0) || Number.isFinite(hipLimit) || !Number.isFinite(outside(lower)))
              return fail("balance", "The planted legs cannot sustain the seat release.");
            hipLimit = lower * pelvic;
            limit = Math.min(90, hipLimit + spinal * backLimit);
          }
        }
        if (distance === 0) break;
        lo = hi;
      }
      const dynamic = !(lo < hi);
      while (hi - lo > Film.FILM_REFINEMENT_ANGLE) {
        const mid = (lo + hi) / 2;
        if (outside(mid) > 0) lo = mid;
        else hi = mid;
      }
      if (hi * pelvic > hipLimit) {
        // Interpolate the fitted release pose as one motion. Clamping
        // a moving pelvis during playback would introduce a speed jump.
        pelvic = hipLimit / hi;
        for (const link of spine) link.share *= (1 - pelvic) / spinal;
      }
      if (dynamic) {
        // The seated centre can remain behind the heels even at maximum
        // flexion. Solve forward momentum at release, with the feet still
        // pinned. The hip and spine cross mid-flexion at peak speed.
        const middle = V.scale(points.reduce((s, p) => V.add(s, p)), 1 / points.length);
        const half = Math.min(from - start, to - from);
        const speed = rest.rate(0.5);
        const h = Math.cbrt(Number.EPSILON) / Q.DEG2RAD;
        let best: { peak: number; duration: number; rate: number } | undefined;
        for (let peak = hi; peak > 2 * h; peak -= step) {
          const mid = peak / 2;
          const a = centre(mid - h, true), c = centre(mid, true), b = centre(mid + h, true);
          if (!a || !c || !b) continue;
          const slope = V.scale(V.subtract(b, a), 1 / (2 * h));
          const unit = capturePoint(c, slope, c.y - floor);
          if (!unit) continue;
          const d = V.subtract(unit, c);
          const rate = ((middle.x - c.x) * d.x + (middle.z - c.z) * d.z) / (d.x * d.x + d.z * d.z);
          const duration = speed * mid / rate;
          if (!(duration > 0 && duration <= half && from + duration < to) || (best && rate >= best.rate)) continue;
          const cp = capturePoint(c, V.scale(slope, rate), c.y - floor);
          if (cp && distanceToFeet(cp) === 0) best = { peak, duration, rate };
        }
        if (!best) return fail("balance", "No planted lean reaches the footprint at seat release.");
        if (from - best.duration > start) pitch.push({ second: from - best.duration, value: 0 });
        pitch.push({ second: from + best.duration, value: best.peak });
      } else pitch.push({ second: from, value: hi });
    }
  }
  const settle = shifting ? end : !rising && pitch.length > 1
    ? Math.min(end, ...row.instants.map((i) => i.filmSecond).filter((s) => s > to)) : to;
  // Keep the centre forward until the seat takes the load. Releasing
  // the lean before touchdown pulls the capture point behind the heels.
  if (to < settle && pitch.at(-1)!.second < to) pitch.push({ second: to, value: pitch.at(-1)!.value });
  pitch.push({ second: settle, value: 0 });
  const angle = poseCurve(pitch, rest);
  const delta = V.subtract(destination, origin);
  // Rearward travel counters the forward lean while the vertical drop
  // continues to touchdown. Minimize the squared departures from both
  // timing profiles by taking their mean in the horizontal plane.
  const retreat = !rising && !shifting && pitch.length > 2 ? pitch[1]!.second : to;
  const across = { x: delta.x, y: 0, z: delta.z };
  const relative = carried && Rigid.prepareRelative(carried(to, false));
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
    const frame = { position, rotation };
    const live = carried && relative && (second > to || (second === to && !left))
      ? Rigid.prepareCompose(carried(second, left))(relative(frame)) : undefined;
    return { root: live ?? frame, velocity: live ? null : velocity, angularVelocity, limbs, joints: a.value === 0 ? base :
      [...base.filter((j) => j.bone !== "spine" && j.bone !== "chest"), ...spine.map(({ joint, share }) =>
        ({ ...joint, flexion: (joint.flexion ?? 0) + share * a.value }))] };
  }
  return { success: true, value: { contacts, footfalls: [], at,
    knots: [...new Set([...pitch.map((key) => key.second), from, to, end,
      ...(shifting ? [from + (to - from) / 2] : [])])].sort((a, b) => a - b) } };
}
