import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieJointPose as Joint,
  IAutoMovieMotionHumanBase as Base,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import type { IAerialInput } from "../human-aerial/IAerialInput";
import { enteredGrips } from "../human-hanging/enteredGrips";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { supportTrajectory } from "../human-support/supportTrajectory";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { barArms } from "./barArms";
import { barFeet } from "./barFeet";
import { barGrips } from "./barGrips";
import { barPosture } from "./barPosture";
import { barRoot } from "./barRoot";
import { barSite } from "./barSite";
import { barWindows } from "./barWindows";

type Support = Extract<IHumanAction.Part, { type: "support" }>;

export function isBar(_action: IHumanAction, part: IHumanAction.Part): boolean {
  return part.type === "support" && !part.props.stances &&
    (!!part.props.keys?.length || part.props.contacts.some((c) => c.effector.type === "foot")) &&
    part.props.contacts.filter((c) => c.kind === "grip" && c.effector.type === "hand").length === 2;
}

export function barSites(actions: readonly IHumanAction[], id: string): readonly string[] {
  const sites = new Set<string>();
  for (const action of actions) for (const part of action.parts) {
    if (part.type !== "support" || !isBar(action, part) || part.props.stances) continue;
    if (action.row.performer === id) {
      sites.add("gripLeft").add("gripRight").add("soleLeft").add("soleRight");
    } else for (const c of part.props.contacts) {
      const source = barSite(c);
      if (source?.entity === id) sites.add(source.site);
    }
  }
  return [...sites];
}

// The following fall is timed before track publication. Its origin needs
// only the final keyed chord and the same measured sockets as playback.
export function barExit(
  action: IHumanAction,
  rig: IRig,
  root: Frame,
  joints: readonly Joint[],
  station?: IAerialInput["station"],
): Result<Frame, Finding, null> {
  const { row } = action;
  const part = action.parts.find((p): p is Support => isBar(action, p));
  const last = part?.props.keys?.at(-1);
  if (!part || !last || !rig.resolve || !rig.skeleton || row.exitBase !== "hanging")
    return motionFailure("motion.bar", "reference", row.action, "a measured final hang",
      "The following action needs a keyed hanging exit.");
  const windows = barWindows(action, part);
  if (!windows.success) return windows;
  const { release, end, hands, times } = windows.value;
  if (release !== end || row.interval.end !== end || times.get(last.time) !== end)
    return motionFailure("motion.bar", "timing", row.action, "a final key on the uncut hang",
      "The terminal posture does not coincide with the handoff.");
  const grips = barGrips(row.performer, hands, rig, root, station);
  if (!grips.success) return grips;
  const final = barPosture(rig, joints)(last);
  const frame = final && barRoot(root, final.bones, grips.value);
  return frame ? { success: true, value: frame } : motionFailure("motion.bar", "reach", last.time,
    "an upright hanging posture within reach", "The final posture cannot span both stations.");
}

export function prepareBar(
  action: IHumanAction,
  part: Support,
  rig: IRig,
  root: Frame,
  joints: readonly Joint[],
  prior: readonly Reader.IContact[],
  station?: IAerialInput["station"],
): Result<ISupportTrack, Finding, null> {
  const { row } = action;
  const { performer, interval: { end: cut } } = row;
  const fail = (kind: string, reason: string, value: string = row.action) =>
    motionFailure("motion.bar", kind, value, "a keyed two-hand suspension", reason, ["props", "keys"]);
  if (!rig.skeleton || !rig.resolve || root.rotation.x || root.rotation.z)
    return fail("reference", "The bar requires an upright measured skeleton.");
  const windows = barWindows(action, part);
  if (!windows.success) return windows;
  const { start, end, grip, release, times, hands } = windows.value;
  const bound = barGrips(performer, hands, rig, root, station);
  if (!bound.success) return bound;
  const grips = bound.value;
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const held = grip === start ? enteredGrips(row, rig, root, joints, prior, Math.min(cut, release),
    (id, site) => grips.find((g) => g.subject === id && g.point === site)?.fixed, hands) : undefined;
  if (held && !held.success) return held;
  const bones = held?.value.bones ?? rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...joints] });
  const arms = barArms(rig, grips, bones, root);
  if (!arms) return fail("reference", "The bar needs two articulated arms.");
  const share = (side: string) => hands.find((c) => c.effector.type === "hand" && c.effector.side === side)?.load?.share;
  if (held) {
    for (const contact of held.value.contacts) {
      const load = share(contact.part === "leftHand" ? "left" : "right");
      if (load !== undefined && load !== contact.load)
        return fail("service", "Changing an entered grip load requires a transfer law.");
      contacts.push(contact);
    }
  }
  else {
    const feet = barFeet(row, rig, bones, root, start, grip, prior, contacts, footfalls);
    if (!feet.success) return feet;
    if (cut >= grip) for (const { side, subject, point } of grips) contacts.push({
      performer, action: row.action, start: grip, end: Math.min(cut, release),
      part: `${side}Hand`, kind: "grip", counterpart: subject, load: share(side) ?? 1 / grips.length,
      support: { kind: "prop", subject, point, carries: false },
    });
  }
  // A standing entry supplies the ground datum. For an entered hang,
  // an untargeted landing uses ContactWindowGround's horizontal default.
  const floor: Frame = held ? { ...root, position: { ...root.position, y: 0 } } : root;
  const authored = new Map<number, Base.ISupportKey<string>>();
  let previous: number = -Infinity;
  for (const key of part.props.keys ?? []) {
    const second = times.get(key.time);
    if (second === undefined || !(previous < second && start <= second && second <= end))
      return fail("timing", "Posture instants must exist and strictly increase.", key.time);
    authored.set(second, key);
    previous = second;
  }
  const events = new Map(row.instants.map((i) => [i.filmSecond, i.name]));
  events.set(start, "start").set(end, "end");
  const knots = [...new Set([start, grip, release, end, ...authored.keys()])].sort((a, b) => a - b);
  const entry = new Map(joints.map((joint) => [joint.bone, joint]));
  const read = barPosture(rig, joints, bones);
  const keys = [];
  const selected = new Set<Bone>();
  const boundaries = new Set([start, grip, release, end]);
  let suspension: Frame | undefined;
  for (const second of knots) {
    const key = authored.get(second);
    const time = key?.time ?? events.get(second)!;
    const preferred = read(key ?? { time, posture: "entered" });
    if (!preferred) return fail("range", "Unresolved posture, tilt or joint limit at a bar key.", time);
    const { posture } = preferred;
    const standing = (second <= grip && start < grip) || (second >= release && release < end);
    if (standing && key?.stop === false && boundaries.has(second))
      return fail("service", "A moving ground transfer needs its own landing velocity.", time);
    // A leg-only key in an established hang does not move the shoulders.
    const unchanged: boolean = !!suspension && Object.keys(posture.joints).every((bone) => /Leg|Foot|Toes/.test(bone) ||
      (bone.endsWith("LowerArm") && posture.joints[bone as Bone]![0] === 0));
    const frame: Frame | undefined = standing ? floor : unchanged ? suspension : barRoot(root, preferred.bones, grips);
    if (!frame) return fail("reach", "The keyed arms cannot span both stations.", time);
    if (second === start && !(V.distance(frame.position, root.position) <= Tolerance.FILM_SITE))
      return fail("support", "The first posture would move the entered root.", time);
    if (second === release && release < end) {
      const feet = barFeet(row, rig, preferred.bones, floor, release, end, prior, contacts, footfalls);
      if (!feet.success) return feet;
    }
    if (!standing) {
      suspension = frame;
      const world = Rigid.preparePoint(frame);
      for (const name of ["soleLeft", "soleRight"]) {
        const sole = rigSite(rig, preferred.bones, name);
        if (!sole) return fail("reference", "Missing the sole needed to measure suspension.", name);
        if (!(world(sole.position).y > floor.position.y))
          return fail("support", "A hanging sole has not cleared the floor.", time);
      }
    }
    if (grip <= second && second <= release) {
      const fitted = arms.fit(frame, preferred.pose, preferred.bones, row.action);
      if (!fitted.success) return fitted;
      for (const j of fitted.value.joints) {
        if (entry.get(j.bone) === j) continue;
        const rest = Rest[j.bone];
        posture.joints[j.bone] = [j.flexion ?? rest?.flexion?.neutral ?? 0,
          j.abduction ?? rest?.abduction?.neutral ?? 0, j.twist ?? rest?.twist?.neutral ?? 0];
      }
    }
    for (const bone of Object.keys(posture.joints) as Bone[]) selected.add(bone);
    keys.push({ time, second, position: frame.position, stop: key?.stop ?? boundaries.has(second), posture });
  }
  for (const key of keys) for (const bone of selected) {
    const rest = Rest[bone], joint = entry.get(bone);
    key.posture.joints[bone] ??= [joint?.flexion ?? rest?.flexion?.neutral ?? 0,
      joint?.abduction ?? rest?.abduction?.neutral ?? 0, joint?.twist ?? rest?.twist?.neutral ?? 0];
    if ((key.second <= grip && start < grip || key.second >= release && release < end) &&
        /Leg|Foot|Toes|hips/.test(bone) && key.posture.joints[bone]!.some((v, i) =>
          v !== keys[0]!.posture.joints[bone]![i]))
      return fail("service", "Changing the planted legs requires a separate foot fit.", key.time);
  }
  const instants = [...row.instants, { name: "start", filmSecond: start }, { name: "end", filmSecond: end }];
  const body = poseKeys({ instants }, { keys, frame: "entry" }, root, joints, selected);
  const path = supportTrajectory(keys, []);
  if (!body || !path || [...body.rates.values()].some((rate) => !(rate <= Number.MAX_VALUE)))
    return fail("timing", "The bar motion cannot be represented on the action clock.");
  return { success: true, value: {
    contacts, footfalls, knots: [...knots.filter((t) => t < cut), cut],
    at(second, left): ITravelPose {
      const sample = body.read(second, left);
      const { position, velocity } = path.at(second, left);
      const frame: Frame = { position, rotation: root.rotation };
      const loaded = (second > grip || (second === grip && !left)) &&
        (second < release || (second === release && (left || release === end)));
      return { root: frame, joints: sample.joints, limbs: loaded ? arms.goals(frame) : {},
        velocity, angularVelocity: sample.angularVelocity! };
    },
  } };
}
