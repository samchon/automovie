import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { bearingPose } from "./bearingPose";

type Part = Extract<IHumanAction.Part, { type: "bearPerson" }>;
interface IRole {
  row: Reader.IAction;
  part: Part;
}

// A reached declaration is a tree of arrays, records and primitive values.
// Partners may have supplied their record properties in different orders.
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b))
    return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) =>
    Object.hasOwn(b, key) && same(Reflect.get(a, key), Reflect.get(b, key)));
}

function clock({ row, part: { props } }: IRole) {
  const times = new Map(row.instants.map((i) => [i.name, i.filmSecond]));
  const start = times.get(props.start) ?? NaN;
  const end = times.get(props.end) ?? NaN;
  const from = props.reach === undefined ? start : times.get(props.reach) ?? NaN;
  const to = props.back === undefined ? end : times.get(props.back) ?? NaN;
  return { from, start, end, to };
}

/** One material fit per matched pair. Read either side directly without a recursive partner seek. */
export function preparePersonBearing(
  actions: readonly IHumanAction[],
  context: IGoalContext,
  previous: ReadonlyMap<string, ApplyGoals>,
  contacts: Reader.IContact[],
  consumed: Set<IHumanAction.Part>,
): IAutoMovieResult<ReadonlyMap<string, ApplyGoals>, IAutoMovieCompilerFinding, null> {
  const roles: IRole[] = [];
  for (const { row, parts } of actions) for (const part of parts)
    if (part.type === "bearPerson") roles.push({ row, part });
  const result = new Map(previous);
  const prepared: Reader.IContact[] = [];
  const paired = new Set<IHumanAction.Part>();
  const rest = Sampling.prepareMinimumJerk();
  for (const item of roles) {
    const { part, row } = item;
    if (part.props.role !== "borne") continue;
    const { from, start, end, to } = clock(item);
    const { partners, key, secondKey, extra, down } = part.props;
    const fail = (kind: string, reason: string) => motionFailure("motion.bearPerson", kind, row.action,
      "matching independent participants with ordered bearing intervals", reason);
    if (partners.borne !== row.performer || partners.bearer === partners.borne ||
        !(row.interval.start === from && from <= start && start < end && end <= to && to === row.interval.end))
      return fail("timing", "The coupling is incomplete, self-referential or out of order.");
    if (partners.second || secondKey || extra || down)
      return fail("service", "A multiple bearer, additional load or prescribed landing needs a separate solve.");
    const peers = roles.filter((other) => other.row.performer === partners.bearer &&
      other.part.props.role === "bearer" && other.row.interval.start === from && other.row.interval.end === to);
    const peer = peers[0];
    if (peers.length !== 1 || !peer || consumed.has(peer.part) || paired.has(peer.part) ||
        !same(clock(peer), { from, start, end, to }) ||
        !same({ ...part.props, role: "bearer" }, peer.part.props))
      return fail("conflict", "The two bodies do not name the same hold on the same clock.");
    function participant(role: IRole) {
      const rig = context.rigs.get(role.row.performer);
      const source = context.base(role.row.performer, { filmSecond: from });
      return rig?.resolve && source?.bones && !source.limbs.length ? { rig, source, row: role.row } : undefined;
    }
    const bearer = participant(peer), borne = participant(item);
    if (!bearer || !borne) return fail("reference", "Missing independent articulated entry poses.");
    const fit = bearingPose(bearer, borne, key, start, end, prepared, from, to);
    if (!fit.success) return fit;
    for (const role of ["bearer", "borne"] as const) {
      const { rig, source } = role === "bearer" ? bearer : borne;
      const held = fit.value[role];
      const initial = source.motion?.pose;
      const entry = new Map(initial?.joints.map((joint) => [joint.bone, joint]));
      const curves = held.pose.joints.filter((joint) => joint !== entry.get(joint.bone)).map((joint) => {
        const a = entry.get(joint.bone);
        function axis(key: "flexion" | "abduction" | "twist") {
          const x = a?.[key] ?? AutoMovieHumanoidRestFrame[joint.bone]?.[key]?.neutral ?? 0;
          const y = joint[key];
          return (s: number) => y === null ? null : x + s * (y - x);
        }
        const flexion = axis("flexion"), abduction = axis("abduction"), twist = axis("twist");
        return (s: number) => ({ bone: joint.bone, flexion: flexion(s), abduction: abduction(s), twist: twist(s) });
      });
      const pelvis = rigSite(rig, source.bones!, "hips");
      if (!pelvis) return fail("reference", "Missing measured pelvis.");
      const pivot = pelvis.position;
      const origin = Rigid.preparePoint(source.root)(pivot);
      const delta = V.subtract(Rigid.preparePoint(held.root)(pivot), origin);
      // Arc the borne pelvis slightly outward and upward during lift and setDown
      // (zero value and zero slope at s=0 and s=1) so the lifted body clears the
      // bearer's torso and arms instead of interpolating straight through them.
      const away = role === "borne" ? (() => {
        const sep = V.subtract(borne.source.root.position, bearer.source.root.position);
        const horiz = Math.hypot(sep.x, sep.z);
        return horiz > 1e-6 ? { x: (sep.x / horiz) * 0.25, y: 0.16, z: (sep.z / horiz) * 0.25 }
          : { x: 0, y: 0.16, z: 0 };
      })() : undefined;
      const angle = Q.prepareSlerp(source.root.rotation, held.root.rotation);
      const rotation = Q.multiply(held.root.rotation, Q.inverse(source.root.rotation));
      const length = Math.hypot(rotation.x, rotation.y, rotation.z);
      const spin = V.scale(rotation, length ? (rotation.w < 0 ? -2 : 2) * Math.atan2(length, Math.abs(rotation.w)) / length : 0);
      const prior = result.get(source.id);
      result.set(source.id, (instant, actor) => {
        const time = instant.filmSecond;
        const left = instant.side === "left";
        if (time < from || time > to || (time === from && left) || (time === to && !left))
          return prior ? prior(instant, actor) : { success: true, value: actor };
        if (time >= start && time <= end)
          return { success: true, value: { ...actor, root: held.root, bones: held.bones, motion: {
            pose: held.pose, expression: actor.motion?.expression ?? null } } };
        const duration = time < start ? start - from : end - to;
        const u = (time - (time < start ? from : to)) / duration;
        const s = rest.share(u), rate = rest.rate(u) / duration;
        const bump = away ? 16 * s * s * (1 - s) * (1 - s) : 0;
        const bumpRate = away ? 32 * s * (1 - s) * (1 - 2 * s) * rate : 0;
        const joints = new Map(entry);
        for (const curve of curves) {
          const joint = curve(s);
          joints.set(joint.bone, joint);
        }
        const pose = { ...held.pose, joints: [...joints.values()] };
        const q = angle(s);
        const arm = Q.rotateVector(q, pivot);
        const center = away ? V.addScaled(V.addScaled(origin, delta, s), away, bump) : V.addScaled(origin, delta, s);
        const root = { rotation: q, position: V.subtract(center, arm) };
        const angularVelocity = V.scale(spin, rate);
        const linear = away ? V.addScaled(V.scale(delta, rate), away, bumpRate) : V.scale(delta, rate);
        const velocity = V.subtract(linear, V.cross(angularVelocity, arm));
        return { success: true, value: { ...actor, root, velocity, angularVelocity, bones: rig.resolve!(pose),
          motion: { pose, expression: actor.motion?.expression ?? null } } };
      });
    }
    paired.add(part).add(peer.part);
  }
  for (const role of roles) if (!paired.has(role.part))
    return motionFailure("motion.bearPerson", "reference", role.row.action, "a matching borne participant",
      "No carried body shares this bearing interval.");
  for (const part of paired) consumed.add(part);
  for (const contact of prepared) contacts.push(contact);
  return { success: true, value: result };
}
