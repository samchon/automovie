import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionHumanHandSequenceContact as Contact,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareDigitContact } from "../human-digit/prepareDigitContact";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { goalFrame } from "../human-goals/goalFrame";
import { handSite } from "../human-goals/handSite";
import { bindPowerDigits } from "../human-power-grip/bindPowerDigits";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite } from "../performance/retainedRigs";
import { admitHandCustody } from "./admitHandCustody";
import { contactHands } from "./contactHands";
import { handPrecision } from "./handPrecision";
import { prepareClosure } from "./prepareClosure";
import { prepareHandJoinings } from "./prepareHandJoinings";
import { prepareHandKeys } from "./prepareHandKeys";
import { prepareHeldKeys } from "./prepareHeldKeys";
import { preparePressKeys } from "./preparePressKeys";

export { contactHands } from "./contactHands";
export { handSites } from "./handSites";

export function prepareHandContacts(
  snapshot: Pick<IPerformanceSnapshot, "timing">,
  context: IGoalContext,
): Result<IHandContacts, Finding, null> {
  const contacts: Reader.IContact[] = [];
  const consumed = new Set<IHumanAction.Part>();
  const tracks = new Map<string, ISequence[]>();
  const actions = snapshot.timing.humans ?? [];
  const joinings = prepareHandJoinings(context.rigs, actions);
  for (const performer of context.actors) {
    const sides = contactHands(actions, performer);
    if (!sides.size) continue;
    const rig = context.rigs.get(performer);
    context.visit?.(undefined);
    if (!rig?.resolve || !rig.skeleton)
      return motionFailure("motion.hand", "reference", performer, "a posed hand skeleton",
        "The finger sequence cannot read its entered hand.", [performer]);
    const pending: {
      start: number; row: Reader.IAction; part: Part; times: Map<string, number>;
      pinch?: { length: number; width: number };
    }[] = [];
    const poses: { start: number; end: number; bone: Bone }[] = [];
    for (const { row, parts } of actions) {
      if (row.performer !== performer) continue;
      context.visit?.(row);
      const times = new Map(
        row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
      );
      for (const source of parts) {
        let part = source;
        if (source.type === "handFasten") {
          const { side, start, time, holdEnd, end, fastener } = source.props;
          const thumb = fastener.type === "zip"
            ? fastener.pull[0]
            : fastener.button;
          const opposite = thumb.entity &&
            context.props.drives?.opposite?.(thumb.entity, thumb.site);
          const index = fastener.type === "zip"
            ? fastener.pull[1]
            : opposite && { type: "offset" as const, of: thumb, transform: opposite };
          if (!index) return motionFailure("motion.hand", "reference", thumb.site, "a measured opposing surface",
            "The driven pinch has no opposite contact.", [row.action, "fastener"]);
          // Both targets translate on a common slider. Keep the fitted
          // joint angles until release and recheck both pads on playback.
          part = { type: "handSequence", props: { side, start, back: end, keys: [
            { time, digits: [
              { type: "contact", digit: "thumbPad", target: thumb },
              { type: "contact", digit: "indexPad", target: index },
            ] },
            { time: holdEnd, digits: [] },
          ] } };
        }
        if (part.type === "poseKeys") {
          // A later body pose may take over individual phalanges. These
          // curves already belong to the base, so only retain their bounds.
          const { keys, channels } = part.props;
          const start = keys.length ? times.get(keys[0]!.time) : undefined;
          const end = keys.length
            ? times.get(keys[keys.length - 1]!.time)
            : undefined;
          if (
            start === undefined ||
            end === undefined ||
            start > row.interval.end
          )
            continue;
          for (const bone of rig.parents.keys()) {
            const side = bone.startsWith("left") ? "left" : "right";
            if (
              !sides.has(side) ||
              (channels &&
              !channels.includes(`${side}Hand`))
            )
              continue;
            if (keys.some((key) => key.posture.joints[bone]))
              poses.push({ bone, start, end: Math.min(row.interval.end, end) });
          }
          continue;
        }
        if ((part.type !== "handShape" && part.type !== "handSequence" && part.type !== "handDriveHeld" && part.type !== "handClose" &&
            !(part.type === "pressSites" && part.props.arms === "kept")) ||
            !part.props.side || !sides.has(part.props.side)) continue;
        consumed.add(source);
        const start = times.get(
          part.type === "handClose"
            ? (part.approach?.start ?? part.props.open?.start ?? "start")
            : (part.props.start ?? "start"),
        );
        if (start === undefined) return motionFailure("motion.hand", "timing", row.action, "a sequence start",
          "The finger sequence has no departure instant.", [row.action, "start"]);
        if (start < row.interval.end) {
          const drive = part.type === "handDriveHeld" ? part.props : undefined;
          const site = drive &&
            context.props.participants?.get(drive.prop)?.affordances?.find((
            item,
          ) => item.id === drive.by.site);
          const pinch = site?.kind === "handle" && site.grip === "precision" && site.length && site.aperture
            ? { length: site.length, width: site.aperture }
            : undefined;
          pending.push({
            start: pinch ? (times.get("start") ?? start) : start,
            row,
            part,
            times,
            pinch,
          });
        }
      }
    }
    const list: ISequence[] = [];
    const bindings = new Map<Part["props"]["side"], ReturnType<typeof bindPowerDigits>>();
    const previous = new Map<Bone, ISequence>();
    for (
      const { start, row, part, times, pinch } of
      pending.sort((a, b) => a.start - b.start)
    ) {
      const { action } = row;
      context.visit?.(row);
      const { side } = part.props;
      if (!side) return motionFailure("motion.hand", "reference", action, "a pressing hand",
        "The digit track has no selected wrist.", [action, "side"]);
      if (part.type === "handSequence") {
        const custody = admitHandCustody(context, row, part.props);
        if (!custody.success) return custody;
      }
      const entry = (context.traceEntry ?? context.base)(performer, {
        filmSecond: start,
      });
      if (entry && "success" in entry) return entry;
      if (!entry) return motionFailure("motion.hand", "reference", performer, "an entered hand",
        "The finger sequence cannot read the wrist.", [action, side]);
      const entered = overlay(
        list,
        entry.motion?.pose.joints ?? [],
        start,
        false,
      );
      const windows: IWindow[] = [];
      const fits = new Map<Contact["digit"], Fit>();
      const keys = part.type === "handSequence" ? part.props.keys : [];
      const actors = new Map<number, Reader.ISubject>();
      let precision: ReturnType<typeof handPrecision> | undefined;
      if (part.type === "handClose" && !bindings.has(side)) {
        const geometry = rig.geometry ?? rig.segments ?? rig.profile;
        if (!geometry) return motionFailure("motion.hand", "reference", side, "measured digit solids",
          "The closing hand has no retained phalanges.", [action, side]);
        bindings.set(
          side,
          bindPowerDigits(rig.skeleton, geometry.segments, side),
        );
      }
      const track = part.type === "pressSites"
        ? preparePressKeys(context, row, part.props, side, times, entry, entered)
        : part.type === "handClose"
        ? prepareClosure(context, row, part, times, start, entered, bindings.get(side)!, contacts, joinings)
        : part.type === "handDriveHeld"
        ? prepareHeldKeys(context, row, part.props, times, entry, entered, pinch)
        : prepareHandKeys(row, part, entry.root, entered, rig.parents.keys(), (
          contact,
          index,
        ) => {
        const key = keys[index]!;
        const time = times.get(key.time);
        const next = keys[index + 1];
        const until = next ? times.get(next.time) : time;
        const path = [action, "keys", index, contact.digit];
        if (
          time === undefined || until === undefined || time > row.interval.end
        )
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
        const posed = overlay(list, actor.motion?.pose.joints ?? [], time, instant.side === "left");
        const fitted = solve(actor.root, posed, target.value);
        if (!fitted.success) return fitted;
        const { normal, forward, joints } = fitted.value;
        const rotation = Rotation.aimPlane({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, normal, forward, 0);
        if (
          !(Q.angle(rotation, opposed(target.value)) <= precision.value.radians)
        )
          return motionFailure("motion.hand", "reach", site, "opposing normals and aligned contact tangents",
            "The fitted digit does not meet the full target frame.", path);
        windows.push({ site, start: time, end: contact.hold === false ? time : until,
          target: contact.target, ...precision.value });
        return { success: true, value: joints };
      });
      if (!track.success) return track;
      const stop = Math.min(row.interval.end, track.value.end);
      const begin = part.type === "pressSites" ? track.value.start : start;
      const sequence: ISequence = {
        start: begin,
        stop,
        keys: track.value,
        windows,
        exit: track.value.read(stop, true).joints,
        until: new Map(),
      };
      for (const bone of track.value.rates.keys()) {
        const prior = previous.get(bone);
        if ((prior && begin < prior.stop) ||
            poses.some((pose) => pose.bone === bone && pose.start < stop && begin < pose.end))
          return motionFailure("motion.hand", "conflict", bone, "one writer per digit",
            "Two tracks control the same finger segment.", [action, side]);
        if (prior)
          prior.until.set(bone, Math.min(prior.until.get(bone) ?? begin, begin));
        for (const pose of poses) if (pose.bone === bone && pose.start >= stop)
          sequence.until.set(bone, Math.min(sequence.until.get(bone) ?? pose.start, pose.start));
        previous.set(bone, sequence);
      }
      list.push(sequence);
    }
    if (list.length) tracks.set(performer, list);
  }
  return {
    success: true,
    value: { contacts, consumed, apply: tracks.size ? apply : undefined },
  };

  // Check the actual displayed material on a hold. No inverse solve on a read.
  function apply(
    instant: Reader.IInstant,
    actor: Reader.ISubject,
  ): ReturnType<ApplyGoals> {
    const list = tracks.get(actor.id);
    if (!list) return { success: true, value: actor };
    const t = instant.filmSecond;
    const left = instant.side === "left" ||
      (!instant.side &&
      t === context.terminal);
    const rig = context.rigs.get(actor.id)!;
    const base = actor.motion?.pose ??
      { skeleton: rig.skeleton!.id, root: null, joints: [] };
    const joints = overlay(list, base.joints, t, left);
    if (joints === base.joints) return { success: true, value: actor };
    const pose = { ...base, joints: [...joints] };
    const bones = rig.resolve!(pose);
    const value: Reader.ISubject = {
      ...actor,
      bones,
      motion: { pose, expression: actor.motion?.expression ?? null },
    };
    for (const { windows } of list) for (const window of windows) {
      if (window.start === window.end ? t !== window.start :
          left ? t <= window.start || t > window.end : t < window.start || t >= window.end) continue;
      const goal = goalFrame(context, window.target, instant, value);
      if (!goal.success) return { ...goal, value };
      const local = rigSite(rig, bones, window.site);
      const actual = local && Rigid.prepareCompose(actor.root)(local);
      if (!actual || !(V.distance(actual.position, goal.value.position) <= window.metres &&
          Q.angle(actual.rotation, opposed(goal.value)) <= window.radians))
        return { ...motionFailure("motion.hand", "reach", window.site, "a maintained material contact",
          "The displayed digit misses its target frame.", [actor.id, window.site]), value };
    }
    return { success: true, value };
  }
}
type Part = Extract<IHumanAction.Part, { type: "handShape" | "handSequence" | "handDriveHeld" | "handClose" | "pressSites" }>;

type Fit = NonNullable<ReturnType<typeof prepareDigitContact>["value"]>;

interface IHandContacts {
  contacts: readonly Reader.IContact[];
  consumed: ReadonlySet<IHumanAction.Part>;
  apply?: ApplyGoals;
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

function opposed(frame: Frame) {
  // A half turn around the surface tangent reverses +Y and preserves +Z.
  return Q.multiply(frame.rotation, { x: 0, y: 0, z: 1, w: 0 });
}

function overlay(
  list: readonly ISequence[],
  base: readonly IAutoMovieJointPose[],
  time: number,
  left: boolean,
): readonly IAutoMovieJointPose[] {
  let result: Map<Bone, IAutoMovieJointPose> | undefined;
  for (const track of list) {
    if (left ? time <= track.start : time < track.start) break;
    const held = left ? time > track.stop : time >= track.stop;
    const joints = held ? track.exit : track.keys.read(time, left).joints;
    for (const joint of joints) {
      const end = track.until.get(joint.bone);
      if (end !== undefined && (left ? time > end : time >= end)) continue;
      result ??= new Map(base.map((item) => [item.bone, item]));
      result.set(joint.bone, { ...joint });
    }
  }
  return result ? [...result.values()] : base;
}
