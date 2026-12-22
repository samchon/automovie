import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHandSequenceContact as Contact,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IClosingHand } from "../finger-closure/IClosingHand";
import { prepareClosingHand } from "../finger-closure/prepareClosingHand";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { ApplyGoals } from "../human-action/ApplyGoals";
import { prepareDigitContact } from "../human-digit/prepareDigitContact";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { goalFrame } from "../human-goals/goalFrame";
import { handSite } from "../human-goals/handSite";
import type { IScoreClock } from "../human-score/IScoreClock";
import { prepareScoreKeys } from "../human-score/prepareScoreKeys";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRefusal } from "../performance/IRefusal";
import type { IStage } from "../performance/IStage";
import { refuseAction } from "../performance/refuseAction";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { admitHandCustody } from "./admitHandCustody";
import { handPrecision } from "./handPrecision";
import type { IHandHold } from "./IHandHold";
import { contactHands } from "./contactHands";
import { layHandHold } from "./layHandHold";
import { prepareHandHolds } from "./prepareHandHolds";
import { prepareHandKeys } from "./prepareHandKeys";
import { prepareHeldKeys } from "./prepareHeldKeys";
import { preparePressKeys } from "./preparePressKeys";
import { prepareClosure } from "./prepareClosure";

export { contactHands } from "./contactHands";
export { handSites } from "./handSites";

type Part = Extract<IHumanAction.Part, { type: "handShape" | "handSequence" | "handDriveHeld" | "handClose" | "pressSites" | "reachPoint" | "traceSwipe" }>;
type Fit = NonNullable<ReturnType<typeof prepareDigitContact>["value"]>;

interface IHandContacts {
  readonly contacts: readonly Reader.IContact[];
  readonly consumed: ReadonlySet<IHumanAction.Part>;
  /** Everyone whose fingers `apply` lays. */
  readonly performers: readonly string[];
  readonly apply?: ApplyGoals;
}

/** What the limbs do, from which the hands that hold and bear are read. */
interface IHolding {
  readonly contacts: readonly Reader.IContact[];
  readonly goals: readonly Pick<IGoalTrack, "performer" | "limb" | "start" | "end">[];
}

interface IWindow {
  readonly start: number;
  readonly end: number;
  readonly site: string;
  readonly target: Contact["target"];
  readonly metres: number;
  readonly radians: number;
}

interface ISequence {
  readonly start: number;
  readonly stop: number;
  readonly keys: NonNullable<ReturnType<typeof prepareHandKeys>["value"]>;
  readonly windows: readonly IWindow[];
  readonly exit: readonly IAutoMovieJointPose[];
  readonly until: Map<Bone, number>;
}

/** The authored finger tracks of a performer. */
interface IAuthored {
  readonly rig: IRig;
  readonly list: ISequence[];
  readonly previous: Map<Bone, ISequence>;
  readonly poses: { start: number; end: number; bone: Bone }[];
}

interface IPending {
  readonly performer: string;
  readonly start: number;
  readonly row: Reader.IAction;
  readonly side: AutoMovieHumanSide;
  readonly part: Part | { readonly type: "score"; readonly score: IScoreClock };
  readonly times: ReadonlyMap<string, number>;
  readonly pinch?: { length: number; width: number };
}

function opposed(frame: Frame) {
  // A half turn around the surface tangent reverses +Y and preserves +Z.
  return Q.multiply(frame.rotation, { x: 0, y: 0, z: 1, w: 0 });
}

function overlay(
  track: ISequence,
  base: readonly IAutoMovieJointPose[],
  time: number,
  left: boolean,
): readonly IAutoMovieJointPose[] {
  if (left ? time <= track.start : time < track.start) return base;
  const held = left ? time > track.stop : time >= track.stop;
  let result: Map<Bone, IAutoMovieJointPose> | undefined;
  for (const joint of held ? track.exit : track.keys.read(time, left).joints) {
    const end = track.until.get(joint.bone);
    if (end !== undefined && (left ? time > end : time >= end)) continue;
    result ??= new Map(base.map((item) => [item.bone, item]));
    result.set(joint.bone, { ...joint });
  }
  return result ? [...result.values()] : base;
}

/**
 * Prepare the fingers of every performer on the wrists that the body has reached.
 *
 * The hands that hold and bear come first, closed on what they are on. What an
 * author states for the fingers lies over them, in the order in which it starts.
 * A track finds the fingers as the earlier ones have left them, so those of a
 * refused action are left out and the others are prepared without them.
 *
 * @param holding The contacts and the ways of the limbs. Without them only authored fingers are prepared.
 */
export function prepareHandContacts(
  snapshot: Pick<IPerformanceSnapshot, "timing">,
  context: IGoalContext,
  holding?: IHolding,
): IStage<IHandContacts> {
  const refusals: IRefusal[] = [];
  let actions: readonly IHumanAction[] = snapshot.timing.humans ?? [];
  for (;;) {
    const pass = bindHands(actions, context, holding);
    if (pass.success) return { value: pass.value, refusals };
    const { source, errors } = pass;
    refusals.push(typeof source === "string"
      ? { performer: source, action: null, entry: null, errors } : refuseAction(source, errors));
    actions = actions.filter(({ row }) => typeof source === "string" ? row.performer !== source : row !== source);
  }
}

/** The action, or the whole performer, whose fingers cannot be prepared, and why. */
interface IFault {
  readonly success: false;
  readonly source: Reader.IAction | string;
  readonly errors: readonly Finding[];
}

/** Prepare the fingers of the listed actions, up to the first track that is at fault. */
function bindHands(
  actions: readonly IHumanAction[],
  context: IGoalContext,
  holding: IHolding | undefined,
): { readonly success: true; readonly value: IHandContacts } | IFault {
  const refuse = (source: IFault["source"], errors: IFault["errors"]): IFault => ({ success: false, source, errors });
  const contacts: Reader.IContact[] = [];
  const consumed = new Set<IHumanAction.Part>();
  const authored = new Map<string, IAuthored>();
  const holds = new Map<string, IHandHold[]>();
  const closings: { performer: string; side: AutoMovieHumanSide; start: number; end: number }[] = [];
  const closingHands = new Map<string, ReturnType<typeof prepareClosingHand>>();
  const sampled = context.traceEntry ?? context.base;

  if (holding) prepareHandHolds({
    context, actions, holds, ...holding,
    hand(performer, side) {
      const hand = closingHand(performer, side);
      return hand?.success ? hand.value : null;
    },
    read(performer, instant) {
      const subject = context.base(performer, instant);
      return subject && dressed(subject, instant);
    },
  });
  for (const list of holds.values()) list.sort((a, b) => a.from - b.from);

  const pending: IPending[] = [];
  for (const performer of context.actors) {
    const sides = contactHands(actions, performer);
    if (!sides.size) continue;
    const rig = context.rigs.get(performer);
    if (!rig?.resolve || !rig.skeleton)
      return refuse(performer, motionFailure("motion.hand", "reference", performer, "a posed hand skeleton",
        "The finger sequence cannot read its entered hand.", [performer]).errors);
    const poses: IAuthored["poses"] = [];
    authored.set(performer, { rig, poses, list: [], previous: new Map() });
    for (const { row, parts, score } of actions) {
      if (row.performer !== performer) continue;
      const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
      if (score) for (const side of new Set(score.contacts.map((key) => key.side))) {
        const start: number = row.interval.start + score.start;
        if (start < row.interval.end) pending.push({ performer, start, row, side, part: { type: "score", score }, times });
      }
      for (const part of parts) {
        if (part.type === "poseKeys") {
          // A later body pose may take over individual phalanges. These
          // curves already belong to the base, so only retain their bounds.
          const { keys, channels } = part.props;
          const start = keys.length ? times.get(keys[0]!.time) : undefined;
          const end = keys.length ? times.get(keys[keys.length - 1]!.time) : undefined;
          if (start === undefined || end === undefined || start > row.interval.end) continue;
          for (const bone of rig.parents.keys()) {
            const side = bone.startsWith("left") ? "left" : "right";
            if (!sides.has(side) || (channels && !channels.includes(`${side}Hand`))) continue;
            if (keys.some((key) => key.posture.joints[bone]))
              poses.push({ bone, start, end: Math.min(row.interval.end, end) });
          }
          continue;
        }
        if ((part.type !== "handShape" && part.type !== "handSequence" && part.type !== "handDriveHeld" && part.type !== "handClose" &&
            part.type !== "reachPoint" && part.type !== "traceSwipe" && !(part.type === "pressSites" && part.props.arms === "kept")) ||
            !part.props.side || !sides.has(part.props.side)) continue;
        consumed.add(part);
        const start = times.get(part.type === "handClose"
          ? part.approach?.start ?? part.props.open?.start ?? "start"
          : part.type === "traceSwipe" ? part.props.travel?.[0] ?? "start"
          : part.type === "reachPoint" ? "start" : part.props.start ?? "start");
        if (start === undefined) return refuse(row, motionFailure("motion.hand", "timing", row.action, "a sequence start",
          "The finger sequence has no departure instant.", [row.action, "start"]).errors);
        if (start < row.interval.end) {
          const drive = part.type === "handDriveHeld" ? part.props : undefined;
          const site = drive && context.props.participants?.get(drive.prop)?.affordances?.find((item) => item.id === drive.by.site);
          const pinch = site?.kind === "handle" && site.grip === "precision" && site.length && site.aperture
            ? { length: site.length, width: site.aperture } : undefined;
          pending.push({ performer, start: pinch ? times.get("start") ?? start : start, row,
            side: part.props.side, part, times, pinch });
        }
      }
    }
  }

  // Of two hands that clasp, the later closes on the fingers of the earlier.
  for (const { performer, start, row, side, part, times, pinch } of pending.sort((a, b) => a.start - b.start)) {
    const { rig, list, previous, poses } = authored.get(performer)!;
    const { action } = row;
    if (part.type === "handSequence") {
      const custody = admitHandCustody(context, row, part.props);
      if (!custody.success) return refuse(row, custody.errors);
    }
    const entry = sampled(performer, { filmSecond: start });
    if (entry && "success" in entry) return refuse(row, entry.success ? [] : entry.errors);
    if (!entry) return refuse(row, motionFailure("motion.hand", "reference", performer, "an entered hand",
      "The finger sequence cannot read the wrist.", [action, side]).errors);
    const entered = layered(performer, entry.motion?.pose.joints ?? [], start, false);
    const windows: IWindow[] = [];
    const fits = new Map<Contact["digit"], Fit>();
    const keys = part.type === "handSequence" ? part.props.keys : [];
    const actors = new Map<number, Reader.ISubject>();
    let precision: ReturnType<typeof handPrecision> | undefined;
    let track: ReturnType<typeof prepareHandKeys>;
    if (part.type === "score") track = prepareScoreKeys(context, row, part.score, side, entry, entered);
    else if (part.type === "pressSites") track = preparePressKeys(context, row, part.props, side, times, entry, entered, contacts);
    else if (part.type === "handDriveHeld") track = prepareHeldKeys(context, row, part.props, times, entry, entered, pinch);
    else if (part.type === "handClose") {
      const hand = closingHand(performer, side)!;
      if (!hand.success) return refuse(row, hand.errors);
      track = prepareClosure({
        context, row, part, times, start, entered, contacts, hand: hand.value,
        read(id, instant) {
          const subject = sampled(id, instant);
          return !subject || "success" in subject ? subject : dressed(subject, instant);
        },
        rests: (id, of, second) =>
          !!holds.get(id)?.some((hold) => hold.side === of && hold.start <= second && second <= hold.end) ||
          closings.some((item) => item.performer === id && item.side === of && item.start <= second && second <= item.end),
        closing(id, of) {
          const other = closingHand(id, of);
          return other?.success ? other.value : null;
        },
        joining(id, of) {
          const second = times.get(part.props.start)!;
          for (const other of pending) if (other.performer === id && other.side === of && other.part.type === "handClose" &&
              other.part.props.fingers && other.start <= second && second <= (other.times.get(other.part.props.end ?? "end") ?? second))
            return other.part.props.fingers;
          return undefined;
        },
      });
      closings.push({ performer, side, start: times.get(part.props.start) ?? start,
        end: times.get(part.props.end ?? "end") ?? row.interval.end });
    } else track = prepareHandKeys(row, part, entry.root, entered, rig.parents.keys(), (contact, index) => {
      const key = keys[index]!;
      const time = times.get(key.time);
      const next = keys[index + 1];
      const until = next ? times.get(next.time) : time;
      const path = [action, "keys", index, contact.digit];
      if (time === undefined || until === undefined || time > row.interval.end)
        return motionFailure("motion.hand", "timing", key.time, "a key on the fitted wrist track",
          "The finger key has no displayed wrist at its instant.", path);
      const instant: Reader.IInstant = time === row.interval.end
        ? { filmSecond: time, side: "left" } : { filmSecond: time };
      const actor = actors.get(time) ?? context.base(performer, instant);
      if (!actor) return motionFailure("motion.hand", "reference", performer, "a fitted wrist",
        "The finger key has no carrier pose.", path);
      actors.set(time, actor);
      const target = goalFrame(context, contact.target, instant, actor);
      if (!target.success) return target;
      precision ??= handPrecision(row);
      if (!precision.success) return precision;
      if (contact.freedom && contact.freedom.type !== "fixed")
        return motionFailure("motion.hand", "service", contact.freedom.type, "a fixed surface frame",
          "This contact needs a solver for its free turns or slides.", path);
      const site = handSite(side, contact.digit);
      let solve = fits.get(contact.digit);
      if (!solve) {
        const prepared = prepareDigitContact(rig, side, contact.digit, precision.value.metres);
        if (!prepared.success) return prepared;
        solve = prepared.value;
        fits.set(contact.digit, solve);
      }
      const posed = layered(performer, actor.motion?.pose.joints ?? [], time, instant.side === "left");
      const fitted = solve(actor.root, posed, target.value);
      if (!fitted.success) return fitted;
      const { normal, forward, joints } = fitted.value;
      const rotation = Rotation.aimPlane({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, normal, forward, 0);
      if (!(Q.angle(rotation, opposed(target.value)) <= precision.value.radians))
        return motionFailure("motion.hand", "reach", site, "opposing normals and aligned contact tangents",
          "The fitted digit does not meet the full target frame.", path);
      windows.push({ site, start: time, end: contact.hold === false ? time : until,
        target: contact.target, ...precision.value });
      return { success: true, value: joints };
    });
    if (!track.success) return refuse(row, track.errors);
    const stop = Math.min(row.interval.end, track.value.end);
    const begin = part.type === "pressSites" ? track.value.start : start;
    const sequence: ISequence = { start: begin, stop, keys: track.value, windows,
      exit: track.value.read(stop, true).joints, until: new Map() };
    for (const bone of track.value.rates.keys()) {
      const prior = previous.get(bone);
      if ((prior && begin < prior.stop) ||
          poses.some((pose) => pose.bone === bone && pose.start < stop && begin < pose.end))
        return refuse(row, motionFailure("motion.hand", "conflict", bone, "one writer per digit",
          "Two tracks control the same finger segment.", [action, side]).errors);
      if (prior) prior.until.set(bone, Math.min(prior.until.get(bone) ?? begin, begin));
      for (const pose of poses) if (pose.bone === bone && pose.start >= stop)
        sequence.until.set(bone, Math.min(sequence.until.get(bone) ?? pose.start, pose.start));
      previous.set(bone, sequence);
    }
    for (const hold of holds.get(performer) ?? []) if (hold.side === side) {
      // Fingers that an author moves in a hold leave it from where the author has put them.
      if (hold.start <= begin && stop <= hold.end) {
        hold.leaving = new Map([...hold.leaving, ...sequence.exit.map((joint) => [joint.bone, joint] as const)]);
        for (const { bone } of sequence.exit) sequence.until.set(bone, Math.min(sequence.until.get(bone) ?? hold.end, hold.end));
      } else if (hold.from < stop && stop < hold.start) hold.from = stop;
    }
    holds.get(performer)?.sort((a, b) => a.from - b.from);
    list.push(sequence);
  }
  const performers: readonly string[] = [...context.actors].filter((id) => holds.has(id) || authored.get(id)?.list.length);
  return { success: true, value: { contacts, consumed, performers, apply: performers.length ? apply : undefined } };

  function closingHand(performer: string, side: AutoMovieHumanSide): Result<IClosingHand, Finding, null> | undefined {
    const rig = context.rigs.get(performer);
    const key = `${side}:${performer}`;
    const hand = closingHands.get(key) ?? (rig && prepareClosingHand(rig, side));
    if (hand) closingHands.set(key, hand);
    return hand;
  }

  /** The fingers of a performer, each hold and each authored track over what started before it. */
  function layered(
    id: string,
    base: readonly IAutoMovieJointPose[],
    time: number,
    left: boolean,
  ): readonly IAutoMovieJointPose[] {
    const list = authored.get(id)?.list ?? [];
    let joints = base;
    let next = 0;
    for (const hold of holds.get(id) ?? []) {
      while (next < list.length && list[next]!.start < hold.from) joints = overlay(list[next++]!, joints, time, left);
      joints = layHandHold(hold, joints, time);
    }
    while (next < list.length) joints = overlay(list[next++]!, joints, time, left);
    return joints;
  }

  function dressed(actor: Reader.ISubject, instant: Reader.IInstant): Reader.ISubject {
    const rig = context.rigs.get(actor.id);
    if (!rig?.resolve || !rig.skeleton) return actor;
    const base = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
    const joints = layered(actor.id, base.joints, instant.filmSecond,
      instant.side === "left" || (!instant.side && instant.filmSecond === context.terminal));
    if (joints === base.joints) return actor;
    const pose = { ...base, joints: [...joints] };
    return { ...actor, bones: rig.resolve(pose), motion: { pose, expression: actor.motion?.expression ?? null } };
  }

  // Check the actual displayed material on a hold. No inverse solve on a read.
  function apply(instant: Reader.IInstant, actor: Reader.ISubject): ReturnType<ApplyGoals> {
    const value = dressed(actor, instant);
    if (value === actor || !value.bones) return { success: true, value };
    const t = instant.filmSecond;
    const left = instant.side === "left" || (!instant.side && t === context.terminal);
    const rig = context.rigs.get(actor.id)!;
    for (const { windows } of authored.get(actor.id)?.list ?? []) for (const window of windows) {
      if (window.start === window.end ? t !== window.start :
          left ? t <= window.start || t > window.end : t < window.start || t >= window.end) continue;
      const goal = goalFrame(context, window.target, instant, value);
      if (!goal.success) return { ...goal, value };
      const local = rigSite(rig, value.bones, window.site);
      const actual = local && Rigid.prepareCompose(actor.root)(local);
      if (!actual || !(V.distance(actual.position, goal.value.position) <= window.metres &&
          Q.angle(actual.rotation, opposed(goal.value)) <= window.radians))
        return { ...motionFailure("motion.hand", "reach", window.site, "a maintained material contact",
          "The displayed digit misses its target frame.", [actor.id, window.site]), value };
    }
    return { success: true, value };
  }
}
