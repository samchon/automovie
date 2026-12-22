import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanArmWrestle as Contest,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import { handSite } from "./handSite";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { meetingPalm } from "./meetingPalm";
import { prepareHoldApproach } from "./prepareHoldApproach";

type BracedMeeting = Extract<
  Extract<IHumanAction.Part, { type: "reachArm" }>["props"]["brace"],
  object
>["goal"]["target"] extends infer T
  ? T extends { type: "meeting"; meeting: infer M }
    ? M extends { elbows: unknown }
      ? M
      : never
    : never
  : never;

function samePad(a: Contest.IParamsPad, b: Contest.IParamsPad): boolean {
  return a.prop === b.prop && a.point === b.point;
}

function sameBracedRole(
  a: BracedMeeting["roles"][number],
  b: BracedMeeting["roles"][number],
): boolean {
  return a.name === b.name && a.subject === b.subject && a.side === b.side;
}

function sameBracedMeeting(a: BracedMeeting, b: BracedMeeting): boolean {
  if (a === b) return true;
  if (
    a.kind !== b.kind ||
    !samePad(a.surface, b.surface) ||
    !samePad(a.elbows.first, b.elbows.first) ||
    !samePad(a.elbows.second, b.elbows.second) ||
    a.over.x !== b.over.x ||
    a.over.y !== b.over.y ||
    a.over.z !== b.over.z ||
    a.roles.length !== b.roles.length
  )
    return false;
  for (let i = 0; i < a.roles.length; ++i)
    if (!sameBracedRole(a.roles[i]!, b.roles[i]!)) return false;
  return true;
}

function tagString(value: string): string {
  return `${value.length}:${value}`;
}

function tagNumber(value: number): string {
  return value === 0 ? "0" : String(value);
}

function bracedMeetingKey(
  meeting: BracedMeeting,
  arrival: number,
  release: number,
  keys: readonly { time: number; degrees: number }[],
): string {
  const parts: string[] = [
    tagString(meeting.kind),
    tagString(meeting.surface.prop),
    tagString(meeting.surface.point),
    tagString(meeting.elbows.first.prop),
    tagString(meeting.elbows.first.point),
    tagString(meeting.elbows.second.prop),
    tagString(meeting.elbows.second.point),
    tagNumber(meeting.over.x),
    tagNumber(meeting.over.y),
    tagNumber(meeting.over.z),
    String(meeting.roles.length),
  ];
  for (const r of meeting.roles) {
    parts.push(
      tagString(r.name),
      tagString(r.subject),
      typeof r.side === "string" ? tagString(r.side) : tagString(r.side.type),
    );
  }
  parts.push(tagNumber(arrival), tagNumber(release), String(keys.length));
  for (const k of keys) parts.push(tagNumber(k.time), tagNumber(k.degrees));
  return parts.join("|");
}

const UP: Vector = { x: 0, y: 1, z: 0 };
const FORWARD: Vector = { x: 0, y: 0, z: 1 };

/**
 * Two hands that clasp over planted elbows and turn about the line between them.
 *
 * The declaration fixes the point that the clasp stands over and the angle of the
 * turn. It leaves open where on their pads the elbows stand and how high the
 * hands meet, so those are free within the pads and within the shorter forearm.
 * The second hand holds to the first one, and each body leans as it must.
 *
 * @param pending The braces that still wait for their other arm.
 */
export function prepareBracedMeeting(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachArm" }>["props"],
  pending: Map<string, Map<string, IGoalTrack>>,
): IAutoMovieResult<prepareBracedMeeting.IArm, IAutoMovieCompilerFinding, null> {
  const { brace, side } = props;
  const target = brace?.goal.target;
  const fail = (kind: "service" | "reference" | "timing" | "conflict", reason: string) =>
    motionFailure("motion.meeting", kind, row.performer, "two hands over planted elbows", reason, [row.action, "brace"]);
  if (!brace || brace.goal.effector.type !== "elbow" || brace.goal.effector.side !== side ||
      target?.type !== "meeting" || target.contact !== "elbow" || !("elbows" in target.meeting))
    return fail("service", "The brace must identify the reaching arm's own elbow.");
  const meeting = target.meeting;
  const [first, second] = meeting.roles;
  const role = meeting.roles.find((item) => item.name === target.role);
  if (!first || !second || meeting.roles.length !== 2 || first.subject === second.subject || first.name === second.name ||
      !role || role.subject !== row.performer || role.side !== side ||
      typeof first.side !== "string" || typeof second.side !== "string")
    return fail("reference", "The braced meeting requires two distinct bound arms.");
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const arrival = times.get(brace.start);
  const release = times.get(brace.end);
  const end = props.back ? times.get(props.back) : row.interval.end;
  if (arrival === undefined || release === undefined || end === undefined ||
      row.entry > arrival || arrival >= release || release > end)
    return fail("timing", "The elbow must stay planted throughout the shared turn.");
  const keys: { time: number; degrees: number }[] = [];
  for (const stage of props.stages) {
    if (stage.type !== "goal" || !stage.touch || stage.goal.effector.type !== "hand" ||
        stage.goal.effector.side !== side || (stage.goal.effector.surface ?? "palm") !== "palm" ||
        stage.goal.offset || stage.goal.align !== "frame")
      return fail("service", "The braced arm must drive its own palm.");
    const goal = stage.goal.target;
    const base = goal.type === "turn" ? goal.of : goal;
    if (base.type !== "meeting" || base.role !== role.name || base.contact === "elbow" ||
        !("elbows" in base.meeting) || !sameBracedMeeting(base.meeting, meeting))
      return fail("conflict", "Each stage must preserve the same clasp.");
    if (goal.type === "turn" && (goal.from.type !== "meeting" || goal.to.type !== "meeting" ||
        goal.from.contact !== "elbow" || goal.to.contact !== "elbow" ||
        !("elbows" in goal.from.meeting) || !sameBracedMeeting(goal.from.meeting, meeting) ||
        !("elbows" in goal.to.meeting) || !sameBracedMeeting(goal.to.meeting, meeting) ||
        goal.from.role !== first.name || goal.to.role !== second.name))
      return fail("service", "A turn must follow the directed line between the two planted elbows.");
    const degrees: number = goal.type === "turn" ? goal.degrees : 0;
    const time = times.get(stage.start);
    const stop = stage.end === undefined ? time : times.get(stage.end);
    if (time === undefined || stop === undefined ||
        time < (keys.at(-1)?.time ?? arrival) || time > stop || stop > release)
      return fail("timing", "The braced turn needs ordered stages.");
    keys.push({ time, degrees });
    if (stop > time) keys.push({ time: stop, degrees });
  }
  if (keys[0]?.time !== arrival || keys.at(-1)?.time !== release)
    return fail("timing", "The hand stages must cover the entire brace.");
  const key: string = bracedMeetingKey(meeting, arrival, release, keys);
  const awaiting = pending.get(key);
  if (awaiting?.has(row.performer)) return fail("conflict", "The same performer claimed both sides of the brace.");

  // ---- the place of the elbows and the clasp at the arrival
  const instant: Reader.IInstant = { filmSecond: arrival };
  function arm(subject: string, hand: AutoMovieHumanSide, support: Contest.IParamsPad) {
    const face = pad(context, support);
    const rig = context.rigs.get(subject);
    const palm = rig?.sites.get(handSite(hand));
    const actor = context.base(subject, instant);
    const shoulder = actor?.bones?.[Index[`${hand}UpperArm`]];
    const elbow = actor?.bones?.[Index[`${hand}LowerArm`]];
    const wrist = actor?.bones?.[Index[`${hand}Hand`]];
    const radius = rig?.measures?.get("forearmRadius");
    if (!actor || !rig || !palm || !shoulder || !elbow || !wrist || !face || radius === undefined) return;
    const origin: Vector = Rigid.preparePoint(actor.root)(shoulder.worldPosition);
    const height: number = face.frame.position.y + radius;
    const upper: number = V.distance(shoulder.worldPosition, elbow.worldPosition);
    return { rig, hand, palm, face, radius, origin, height,
      lower: V.distance(elbow.worldPosition, wrist.worldPosition),
      // Metres over the pad between a shoulder and an elbow on it.
      ahead: Math.sqrt(Math.max(0, upper ** 2 - (origin.y - height) ** 2)) };
  }
  const a = arm(first.subject, first.side, meeting.elbows.first);
  const b = arm(second.subject, second.side, meeting.elbows.second);
  if (!pad(context, meeting.surface) || !a || !b)
    return fail("reference", "The braced meeting needs fixed level pads and two measured arms.");
  const line: Vector = { ...V.subtract(b.origin, a.origin), y: 0 };
  if (V.length(line) <= 0) return fail("reference", "The shoulders define no line of approach.");
  const toward: Vector = V.normalize(line);
  const normal: Vector = V.scale(V.cross(UP, toward), a.hand === "right" ? 1 : -1);
  const facing = Rotation.aimPlane(UP, FORWARD, normal, UP, 0);
  const sides = ([[a, false], [b, true]] as const).map(([limb, opposed]) => {
    const wrist: Frame = Rigid.prepareParent(limb.palm.frame)({
      position: meeting.over, rotation: meetingPalm(facing, opposed, limb.hand, limb.rig),
    });
    const back: Vector = V.scale(toward, opposed ? 1 : -1);
    const gap: number = V.dot(V.subtract(limb.origin, wrist.position), back);
    // The elbow stands as far out as the upper arm lets it, on its own side of
    // the clasp, and no lower than where the forearm leans as far as it rises.
    const run: number = Math.max(limb.radius, Math.min(gap - limb.ahead, limb.lower * Math.SQRT1_2));
    const rise: number = Math.sqrt(Math.max(0, limb.lower ** 2 - run ** 2));
    return { ...limb, wrist, back, top: limb.height + rise - wrist.position.y };
  });
  // Both hands meet where the lower one of the two forearms brings them.
  const lift: number = Math.min(...sides.map(({ top }) => top));
  const planted = sides.map(({ wrist, back, face, radius, height, lower }) => {
    const top: Vector = V.addScaled(wrist.position, UP, lift);
    const run: number = Math.sqrt(Math.max(0, lower ** 2 - (top.y - height) ** 2));
    return { wrist: { position: top, rotation: wrist.rotation }, lower,
      ...face.stand({ ...V.addScaled(top, back, run), y: height }, radius) };
  });
  const [from, to] = planted.map(({ elbow }) => elbow) as [Vector, Vector];
  const axis: Vector = V.subtract(to, from);
  if (V.length(axis) <= 0) return fail("reference", "The planted elbows leave no line to turn about.");
  const direction: Vector = V.normalize(axis);
  const rotate = Q.prepareAxisAngle(direction);

  // ---- this performer's arm
  const { share } = Sampling.prepareMinimumJerk();
  function angleAt(filmSecond: number): number {
    let previous = keys[0]!;
    for (const next of keys) {
      if (filmSecond < next.time) return previous.time < next.time
        ? previous.degrees + (next.degrees - previous.degrees) * share((filmSecond - previous.time) / (next.time - previous.time))
        : previous.degrees;
      previous = next;
    }
    return previous.degrees;
  }
  const leads: boolean = role === first;
  const own = planted[leads ? 0 : 1]!;
  const limb = leads ? a : b;
  const counterpart = leads ? second : first;
  const arc: Vector = V.subtract(own.wrist.position, from);
  // The way up from the elbow line, which turns along with the hand.
  const radial: Vector = V.addScaled(arc, direction, -V.dot(arc, direction));
  const stands: number = V.length(radial);
  const raise: readonly IBodyFreedom.IMotion[] = leads && stands > 0 ? [{
    type: "slide", axis: Q.rotateVector(Q.inverse(own.wrist.rotation), V.scale(radial, 1 / stands)),
    point: { x: 0, y: 0, z: 0 }, least: -stands, most: Math.min(a.lower, b.lower) - stands,
  }] : [];
  const way = prepareHoldApproach(row.entry, arrival, release, end);
  const hand = Index[`${side}Hand`];
  const elbowBone = `${side}LowerArm` as const;
  const name: string = `${key}:${row.performer}`;
  const track: IGoalTrack = {
    action: row.action, performer: row.performer, limb: `${side}Arm`, start: row.entry, end, bearing: true,
    terms: ({ filmSecond }) => filmSecond < row.entry || filmSecond > end ? null : {
      free: raise.length ? [{ id: `${name}:height`, share: way(filmSecond).share, motions: raise }] : [],
      span: null,
      // The first hand stands over the declared point, and the second one holds it.
      on: !leads && way(filmSecond).touch
        ? { performer: counterpart.subject, bone: `${counterpart.side as AutoMovieHumanSide}Hand` } : null,
    },
    at({ filmSecond }, owner) {
      const tip = owner.bones?.[hand];
      const middle = owner.bones?.[Index[elbowBone]];
      if (!tip || !middle) return fail("reference", "The braced arm has no pose beneath it.");
      const turn = rotate(angleAt(filmSecond));
      const world = Rigid.prepareCompose(owner.root);
      const { share: s, touch, place } = way(filmSecond);
      const { position, rotation } = place(world(Rigid.bone(tip)), {
        position: V.add(from, Q.rotateVector(turn, arc)), rotation: Q.multiply(turn, own.wrist.rotation),
      });
      return { success: true, value: {
        point: position, rotation, reach: touch ? "exact" : "along",
        bend: V.prepareLerp(world(Rigid.bone(middle)).position, own.elbow)(s),
        ...(touch ? { contact: limb.palm.frame.position, touch: true as const } : {}),
      } };
    },
  };
  const elbow: IBodyPin = {
    performer: row.performer, action: row.action, bone: elbowBone, start: row.entry, end,
    local: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    at(at) {
      const owner = context.base(row.performer, at);
      const middle = owner?.bones?.[Index[elbowBone]];
      if (!owner || !middle || at.filmSecond < row.entry || at.filmSecond > end) return null;
      const { share: s, touch } = way(at.filmSecond);
      return {
        position: V.prepareLerp(Rigid.preparePoint(owner.root)(middle.worldPosition), own.elbow)(s),
        rotation: null, reach: touch ? "exact" : "along",
        terms: { free: own.room.length ? [{ id: `${name}:elbow`, share: s, motions: own.room }] : [], span: null, on: null },
      };
    },
  };
  if (awaiting) pending.delete(key);
  else pending.set(key, new Map([[row.performer, track]]));
  return { success: true, value: { arm: track, elbow } };
}

/** Companion types of {@link prepareBracedMeeting}. */
export namespace prepareBracedMeeting {
  export interface IArm {
    readonly arm: IGoalTrack;
    /** The elbow on its pad. */
    readonly elbow: IBodyPin;
  }
}

/** A fixed level face, and the place of an elbow on it nearest to a wanted one. */
function pad(context: IGoalContext, { prop, point }: Contest.IParamsPad) {
  const placed = context.declarations.get(prop);
  const local = context.props.sites.get(prop)?.get(point);
  const site = context.props.participants?.get(prop)?.affordances?.find((item) => item.id === point);
  if (!placed?.fixed || !local || context.props.drives?.has(prop) || site?.kind !== "surface") return;
  const { width, depth } = site;
  if (!width || !depth) return;
  const frame: Frame = Rigid.prepareCompose(placed.frame)(local);
  if (frame.rotation.x !== 0 || frame.rotation.z !== 0) return;
  const read = Rigid.prepareLocalPoint(frame);
  const world = Rigid.preparePoint(frame);
  function stand(wanted: Vector, radius: number): { elbow: Vector; room: IBodyFreedom.IMotion[] } {
    const at: { x: number; y: number; z: number } = { ...read(wanted) };
    const room: IBodyFreedom.IMotion[] = [];
    for (const [dim, size, axis] of [["x", width!, { x: 1, y: 0, z: 0 }], ["z", depth!, FORWARD]] as const) {
      const half: number = Math.max(0, size / 2 - radius);
      at[dim] = Math.max(-half, Math.min(half, at[dim]));
      if (half > 0) room.push({ type: "slide", axis: Q.rotateVector(frame.rotation, axis),
        point: { x: 0, y: 0, z: 0 }, least: -half - at[dim], most: half - at[dim] });
    }
    return { elbow: world(at), room };
  }
  return { frame, stand };
}
