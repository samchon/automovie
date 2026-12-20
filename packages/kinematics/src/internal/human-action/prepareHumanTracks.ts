import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { poseKeys } from "./poseKeys";

type Keys = NonNullable<ReturnType<typeof poseKeys>>;

export function prepareHumanTracks(
  subject: Reader.ISubject,
  rig: IRig | undefined,
  actions: readonly IHumanAction[],
): IAutoMovieResult<ReturnType<typeof bind>, IAutoMovieCompilerFinding, null> {
  const tracks: { keys: Keys; stop: number }[] = [];
  const contacts: Reader.IContact[] = [];
  const ordered = actions.filter((part) => part.row.performer === subject.id)
    .sort((a, b) => a.row.interval.start - b.row.interval.start);
  let root = subject.root;
  const joints = new Map(subject.motion?.pose.joints.map((joint) => [joint.bone, joint]));
  for (const { row, parts } of ordered) {
    const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
    const entered = [...joints.values()];
    const placement = root;
    for (const part of parts) {
      if (part.type === "entered" || part.type === "enteredStanding" || part.type === "standingEntry") {
        const required = part.props.require;
        if ((part.type !== "entered" && row.entryBase !== "standing") ||
            (required?.base && (!row.entryBase || (typeof required.base === "string"
              ? required.base !== row.entryBase : !required.base.includes(row.entryBase)))))
          return motionFailure("motion.entry", "parameter", subject.id,
            "a compatible base", "The previous action left a different support state.");
        if (!part.props.releaseArm && !required?.held?.length && !required?.partner?.length &&
          !required?.stationary && !required?.free?.length && !required?.planted?.length) continue;
      }
      if (part.type === "stand" && !part.props.sway && !part.props.on && !part.props.side) continue;
      if (part.type === "contact") {
        const { start, end, ...contact } = part.props;
        const a = times.get(start), b = times.get(end);
        if (a === undefined || b === undefined || a > b)
          return motionFailure("motion.contact", "timing", row.action,
            "an ordered contact window", "Both contact endpoints must be declared in order.");
        if (a < row.interval.end) contacts.push({ ...contact, start: a, end: Math.min(row.interval.end, b),
          performer: subject.id, action: row.action, counterpart: null });
        continue;
      }
      if (part.type === "poseKeys" && rig?.skeleton && rig.resolve) {
        const keys = poseKeys(row, part.props, placement, entered, rig.parents.keys());
        if (!keys) return motionFailure("motion.pose", "parameter", row.action,
          "ordered keys with an available frame and supports", "Could not bind the requested pose keys.");
        const stop = Math.min(row.interval.end, keys.end);
        const final = keys.read(stop, true);
        if (final.frame) root = final.frame;
        for (const joint of final.joints) joints.set(joint.bone, joint);
        tracks.push({ keys, stop });
        continue;
      }
      return motionFailure("motion.action", "service", part.type, "a bound action law",
        "This part needs an additional pose or material solution.");
    }
  }
  return { success: true, value: bind(subject, rig, tracks, contacts) };
}

function bind(
  subject: Reader.ISubject,
  rig: IRig | undefined,
  tracks: readonly { keys: Keys; stop: number }[],
  contacts: readonly Reader.IContact[],
) {
  const times = new Set<number>();
  const rates = new Map<Bone, number>();
  let speed = 0, spin = 0;
  let continuous = true;
  for (const { keys, stop } of tracks) {
    const first = keys.read(keys.start, false);
    if (!keys.directTurn() || stop !== keys.end || keys.start !== tracks[0]!.keys.start ||
        (first.frame && !keys.relative && (first.frame.position.x !== subject.root.position.x ||
          first.frame.position.y !== subject.root.position.y || first.frame.position.z !== subject.root.position.z ||
          first.frame.rotation.x !== subject.root.rotation.x || first.frame.rotation.y !== subject.root.rotation.y ||
          first.frame.rotation.z !== subject.root.rotation.z || first.frame.rotation.w !== subject.root.rotation.w)))
      continuous = false;
    if (first.frame && keys.relative && !keys.neutral) continuous = false;
    for (const joint of first.joints) {
      const entry = subject.motion?.pose.joints.find((item) => item.bone === joint.bone);
      if (joint.flexion !== (entry?.flexion ?? 0) || joint.abduction !== (entry?.abduction ?? 0) ||
          joint.twist !== (entry?.twist ?? 0)) continuous = false;
    }
    times.add(stop);
    for (const time of keys.times) if (time <= stop) times.add(time);
    speed += keys.speed;
    spin += keys.spin;
    for (const [bone, rate] of keys.rates) rates.set(bone, (rates.get(bone) ?? 0) + rate);
  }
  function at(second: number, left: boolean) {
    let pose: ReturnType<Keys["read"]> | undefined;
    const joints = new Map<Bone, IAutoMovieJointPose>();
    for (const { keys, stop } of tracks) {
      if (second < keys.start || (second === keys.start && left)) continue;
      const sample = keys.read(Math.min(second, stop), second <= stop && left);
      if (sample.frame) pose = second > stop || (second === stop && !left)
        ? { ...sample, velocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 } } : sample;
      for (const joint of sample.joints) joints.set(joint.bone, joint);
    }
    let motion = subject.motion;
    let bones = subject.bones;
    if ((joints.size || pose) && rig?.skeleton && rig.resolve) {
      const initial = subject.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
      const updated = { ...initial, joints: [
        ...initial.joints.filter(({ bone }) => !joints.has(bone)), ...joints.values(),
      ] };
      motion = { expression: subject.motion?.expression ?? null, pose: updated };
      if (joints.size) bones = rig.resolve(updated);
    }
    return { pose, bones, motion };
  }
  return { at, contacts, animated: tracks.length > 0,
    groupMotion: continuous ? { times: [...times].sort((a, b) => a - b), speed, spin, joints: rates } : null };
}
