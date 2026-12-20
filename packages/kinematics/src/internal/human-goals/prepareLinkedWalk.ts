import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IPreparedGoals } from "./IPreparedGoals";
import { handSite } from "./handSite";
import { prepareDrape } from "./prepareDrape";

const up = { x: 0, y: 1, z: 0 };
const front = { x: 0, y: 0, z: 1 };
type Link = Extract<IHumanAction.Part, { type: "meetingLink" }>;
type Drape = NonNullable<ReturnType<typeof prepareDrape>>;

/** Resolve the leader first. Both sides read one arm solution on the same gait. */
export function prepareLinkedWalk(
  context: IGoalContext,
  actions: readonly IHumanAction[],
): IAutoMovieResult<IPreparedGoals, IAutoMovieCompilerFinding, null> {
  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  const consumed = new Set<IHumanAction.Part>();
  const { rigs } = context;
  // The two forearms and four receiving hands depend on the same three
  // independent base poses. Keep only the current instant of each actor.
  const samples = new Map<string, { time: number; side: Reader.IInstant["side"]; actor: Reader.ISubject }>();
  function base(id: string, instant: Reader.IInstant) {
    const sample = samples.get(id);
    const { filmSecond: time, side } = instant;
    if (sample && sample.time === time && sample.side === side) return sample.actor;
    const actor = context.base(id, instant);
    if (actor) samples.set(id, { time, side, actor });
    return actor;
  }
  const { share } = Sampling.prepareMinimumJerk();
  for (const { row, parts, travel } of actions) for (const part of parts) {
    if (part.type !== "meetingLink" || part.props.role !== "lead" ||
        !part.props.holds.some((hold) => hold.effector.type === "forearm")) continue;
    const { performer, action } = row;
    const { partner, holds, start, end } = part.props;
    const first = holds[0]!;
    const from = row.instants.find((instant) => instant.name === start)?.filmSecond;
    const until = row.instants.find((instant) => instant.name === end)?.filmSecond;
    const failure = (kind: string, reason: string) => motionFailure("motion.link", kind, partner,
      "one reciprocal forearm, wrist and back support on a shared gait", reason, [action, partner]);
    if (!travel || holds.length !== 1 || first.kind !== "bear" || first.effector.type !== "forearm" ||
        (first.on.entity !== undefined && first.on.entity !== partner) || first.on.along ||
        part.props.compliance || part.props.delay || from === undefined || until === undefined ||
        !(row.entry < from && from < until && until < row.interval.end))
      return failure("service", "The drape needs an approach, a walking hold and a withdrawal.");
    const matches = actions.filter(({ row: other, parts: candidates, travel: gait }) =>
      other.performer === partner && gait && candidates.some((item) => item.type === "meetingLink" &&
        item.props.role === "follow" && item.props.partner === performer && item.props.anchor === action));
    const companion = matches[0];
    const link = companion?.parts.find((item): item is Link => item.type === "meetingLink" &&
      item.props.role === "follow" && item.props.partner === performer && item.props.anchor === action);
    if (!companion || matches.length !== 1 || !link || link.props.holds.length !== 2 || consumed.has(link) ||
        companion.row.instants.find((item) => item.name === link.props.start)?.filmSecond !== from ||
        companion.row.instants.find((item) => item.name === link.props.end)?.filmSecond !== until ||
        !(companion.row.entry < from && until < companion.row.interval.end))
      return failure("timing", "The follower does not share the lead's contact window.");
    const side = first.effector.side;
    const shoulder = side === "left" ? "shoulderRight" : "shoulderLeft";
    const region = side === "left" ? "forearmLeft" : "forearmRight";
    const wrist = side === "left" ? "wristLeft" : "wristRight";
    const back = side === "left" ? "backLeft" : "backRight";
    if (first.on.site !== shoulder) return failure("reference", "The drape needs the near shoulder.");
    const rig = rigs.get(performer);
    const other = rigs.get(partner);
    const actor = base(performer, { filmSecond: from });
    const helper = base(partner, { filmSecond: from });
    const pad = actor?.bones && rig && rigSite(rig, actor.bones, back);
    const seat = helper?.bones && other && rigSite(other, helper.bones, shoulder);
    if (!rig?.resolve || !rig.skeleton || !actor || !other || !helper || !seat || !pad)
      return failure("reference", "The walking pair has no measured shoulder or back.");
    const seatWorld = Rigid.prepareCompose(helper.root)(seat);
    const drape = prepareDrape(rig, side, actor, seatWorld);
    const rest = drape?.(Rigid.prepareRelative(actor.root)(seatWorld));
    if (!drape || !rest) return failure("reach", "The forearm cannot bear on the shoulder within joint range.");
    const read = prepareHold(base, performer, partner, drape, seat, from, until, rest);
    const upper = `${side}UpperArm` as const;
    const lower = `${side}LowerArm` as const;
    const hand = `${side}Hand` as const;
    const shoulderBone = `${side}Shoulder` as const;
    const resolve = rig.resolve;
    const skeleton = rig.skeleton.id;
    arms.push({
      performer, action, limb: `${side}Arm`, start: row.entry, end: row.interval.end,
      bearing: true,
      at(instant, owner) {
        const t = instant.filmSecond;
        const hold = read(instant);
        if (!hold) return failure("reach", "The gait moved the shoulder beyond forearm reach.");
        const u = t < from ? share((t - row.entry) / (from - row.entry))
          : t > until ? share((row.interval.end - t) / (row.interval.end - until)) : 1;
        const pose = owner.motion?.pose ?? { skeleton, root: null, joints: [] };
        const joints = pose.joints.filter(({ bone }) => bone !== shoulderBone && bone !== upper && bone !== lower);
        for (const joint of hold.joints) {
          if (u === 1) joints.push(joint);
          else {
            const src = pose.joints.find((value) => value.bone === joint.bone);
            const axis = (key: "flexion" | "abduction" | "twist") => {
              const value = src?.[key] ?? Rest[joint.bone]?.[key]?.neutral ?? 0;
              return value + ((joint[key] ?? Rest[joint.bone]?.[key]?.neutral ?? 0) - value) * u;
            };
            joints.push({ bone: joint.bone, flexion: axis("flexion"), abduction: axis("abduction"), twist: axis("twist") });
          }
        }
        const placed = { ...pose, joints };
        const bones = resolve(placed);
        const tip = bones[Index[hand]]!;
        const world = Rigid.preparePoint(owner.root);
        return { success: true, value: {
          point: world(tip.worldPosition), rotation: Q.multiply(owner.root.rotation, tip.worldRotation),
          bend: world(bones[Index[lower]]!.worldPosition), reach: "exact", fitted: { pose: placed, bones },
        } };
      },
    });
    contacts.push({ performer, action, start: from, end: until, part: lower, kind: "bear", region,
      counterpart: partner, support: { kind: "person", subject: partner, type: "region", region: shoulder } });
    for (const { effector, kind, on } of link.props.holds) {
      const grip = kind === "grip";
      const target = grip ? wrist : back;
      if ((!grip && kind !== "bear") || effector.type !== "hand" || effector.surface !== (grip ? "grip" : "palm") ||
          (effector.side === side) !== grip || on.site !== target || on.along ||
          (on.entity !== undefined && on.entity !== performer))
        return failure("reference", "The helper needs an outer wrist grip and an inner palm on the back.");
      const arm = effector.side;
      const material = other.sites.get(handSite(arm, effector.surface));
      if (!material || material.bone !== `${arm}Hand`) return failure("reference", "Missing receiving hand surface.");
      const parent = Rigid.prepareParent(material.frame);
      const tangent = grip ? { x: arm === "left" ? -1 : 1, y: 0, z: 0 } : front;
      const follower = companion.row;
      arms.push({
        performer: partner, action: follower.action, limb: `${arm}Arm`, start: follower.entry, end: follower.interval.end,
        freeArm: { arrival: from, release: until, base: (instant) => base(partner, instant) },
        at(instant, owner) {
          const lead = base(performer, instant);
          const frame = grip ? read(instant)?.wrist : pad;
          const source = owner.bones?.[Index[`${arm}UpperArm`]];
          const elbow = owner.bones?.[Index[`${arm}LowerArm`]];
          if (!lead || !frame || !source || !elbow) return failure("reference", "Missing a supported wrist or torso.");
          const point = Rigid.prepareCompose(lead.root)(frame);
          const origin = Rigid.preparePoint(owner.root)(source.worldPosition);
          const normal = V.scale(Q.rotateVector(grip ? owner.root.rotation : point.rotation, grip ? front : up), -1);
          const span = V.distance(source.worldPosition, elbow.worldPosition);
          const pole = V.subtract(point.position, origin);
          if (!grip) pole.y += span / 2;
          if (!V.length(V.cross(normal, pole))) return failure("reach", "The hand has no approach tangent.");
          const rotation = Rotation.aimPlane(up, tangent, normal, pole, 0);
          const pose = parent({ position: point.position, rotation });
          const bend = V.add(origin, Q.rotateVector(owner.root.rotation, { x: 0, y: -span, z: grip ? span : -span }));
          return { success: true, value: {
            point: pose.position, rotation: pose.rotation, bend, contact: material.frame.position, reach: "exact",
          } };
        },
      });
      contacts.push({ performer: partner, action: follower.action, start: from, end: until,
        part: `${arm}Hand`, kind, counterpart: performer, ...(!grip && { region: arm === "left" ? "palmLeft" : "palmRight" }),
        support: { kind: "person", subject: performer, type: "region", region: target } });
    }
    consumed.add(part).add(link);
  }
  return { success: true, value: { arms, contacts, consumed } };
}

function prepareHold(
  base: IGoalContext["base"], performer: string, partner: string, drape: Drape, shoulder: Frame,
  start: number, end: number, rest: NonNullable<ReturnType<Drape>>,
) {
  let time: number | undefined;
  let side: Reader.IInstant["side"];
  let held: ReturnType<Drape>;
  return (instant: Reader.IInstant) => {
    if (instant.filmSecond <= start || instant.filmSecond >= end) return rest;
    if (instant.filmSecond === time && side === instant.side) return held;
    const actor = base(performer, instant);
    const helper = base(partner, instant);
    if (!actor || !helper) return;
    held = drape(Rigid.prepareRelative(actor.root)(Rigid.prepareCompose(helper.root)(shoulder)));
    time = instant.filmSecond;
    side = instant.side;
    return held;
  };
}
