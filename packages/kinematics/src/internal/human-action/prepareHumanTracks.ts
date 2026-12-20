import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareTravelTrack } from "../human-travel/prepareTravelTrack";
import type { ITravelTrack } from "../human-travel/ITravelTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { prepareLimbFit } from "./prepareLimbFit";
import { poseKeys } from "./poseKeys";

type Keys = NonNullable<ReturnType<typeof poseKeys>>;

type Walk = { track: ITravelTrack; row: Reader.IAction; start: number; stop: number;
  offset: number; knots: ReadonlyMap<number, number> };
type Goal = Pick<IAutoMovieHumanLimbGoal, "point" | "bend" | "rotation" | "reach" | "contact" | "limits">;
type Hold = { limb: AutoMovieHumanLimb; start: number; end: number; action: string; goal: Goal };
type Fit = NonNullable<ReturnType<typeof prepareLimbFit>>;

export function prepareHumanTracks(
  subject: Reader.ISubject,
  rig: IRig | undefined,
  actions: readonly IHumanAction[],
  pending?: Set<IHumanAction.Part>,
): IAutoMovieResult<ReturnType<typeof bind>, IAutoMovieCompilerFinding, null> {
  const tracks: { keys: Keys; stop: number }[] = [];
  const contacts: Reader.IContact[] = [];
  const walk: Walk[] = [];
  const holds: Hold[] = [];
  const fits = new Map<AutoMovieHumanLimb, Fit>();
  function bindFit(limb: AutoMovieHumanLimb): boolean {
    if (fits.has(limb)) return true;
    const solve = rig && prepareLimbFit(rig, limb);
    if (!solve) return false;
    fits.set(limb, solve);
    return true;
  }
  const ordered = actions.filter((part) => part.row.performer === subject.id)
    .sort((a, b) => a.row.interval.start - b.row.interval.start);
  let root = subject.root;
  const joints = new Map(subject.motion?.pose.joints.map((joint) => [joint.bone, joint]));
  for (const { row, parts, travel, travelOffset = 0 } of ordered) {
    const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
    const entered = [...joints.values()];
    const placement = root;
    for (const part of parts) {
      if (part.type === "cue") continue;
      if (part.type === "keepClear") return motionFailure("motion.clearance", "service", row.action,
        "continuous separation on the complete declared interval",
        "The moving shapes have no certified clearance bound.");
      if (pending) {
        if (part.type === "gripOn" || part.type === "custodyLaunch" || part.type === "custodyPlace" ||
            part.type === "custodyMove" || part.type === "custodyCarry" || part.type === "custodyShare" ||
            part.type === "moveHeld" || (part.type === "claim" && part.props.role === "grip")) continue;
        if (part.type === "reachArm" || part.type === "meetingLink" ||
            (part.type === "limb" && (part.props.on || part.props.alternatives))) {
          pending.add(part);
          continue;
        }
      }
      if (part.type === "entered" || part.type === "enteredStanding" || part.type === "standingEntry") {
        const required = part.props.require;
        if ((part.type !== "entered" && row.entryBase !== "standing") ||
            (required?.base && (!row.entryBase || (typeof required.base === "string"
              ? required.base !== row.entryBase : !required.base.includes(row.entryBase)))))
          return motionFailure("motion.entry", "parameter", subject.id,
            "a compatible base", "The previous action left a different support state.");
        if (!part.props.releaseArm && !required?.partner?.length && !required?.stationary &&
            !required?.planted?.length && (pending || (!required?.free?.length && !required?.held?.length &&
              !required?.bearing?.length && !required?.hoist))) continue;
      }
      if (part.type === "stand" && !part.props.sway && !part.props.on && !part.props.side) continue;
      if (part.type === "travel" && travel && rig) {
        if (subject.clinical || subject.motion?.pose.root ||
            entered.some(({ bone }) => /Leg|Foot|Toes/.test(bone) || bone === "hips") ||
            !bindFit("leftLeg") || !bindFit("rightLeg"))
          return motionFailure("motion.travel", "base", row.action, "two standing legs",
            "The step plan requires the measured standing pose.");
        const track = prepareTravelTrack(travel, rig);
        if (!track.success) return track;
        const film = (time: number) => row.entry + (travelOffset + time);
        const start = film(0);
        if (start >= row.interval.end) continue;
        const stop = Math.min(film(travel.seconds), row.interval.end);
        const knots = new Map<number, number>([[start, 0]]);
        const plants = { left: row.interval.start, right: row.interval.start };
        function plant(side: "left" | "right", until: number): void {
          const end = Math.min(row.interval.end, until);
          if (plants[side] >= end) return;
          contacts.push({ performer: subject.id, action: row.action, kind: "plant",
            part: side === "left" ? "leftFoot" : "rightFoot", support: { kind: "ground", height: placement.position.y },
            start: plants[side], end, counterpart: null });
        }
        for (const step of travel.footfalls) {
          const leave = film(step.leave), touch = film(step.time);
          if (leave >= stop) break;
          if (!(leave < touch) || (knots.has(leave) && knots.get(leave) !== step.leave))
            return motionFailure("motion.travel", "timing", row.action, "distinct footfall instants",
              "Film time cannot distinguish these steps.");
          plant(step.side, leave);
          plants[step.side] = touch;
          knots.set(leave, step.leave);
          if (touch <= stop) knots.set(touch, step.time);
        }
        plant("left", row.interval.end);
        plant("right", row.interval.end);
        walk.push({ row, track: track.value, start, stop, offset: travelOffset, knots });
        root = stop === film(travel.seconds) ? travel.exit : track.value.at(knots.get(stop) ?? stop - start).root;
        continue;
      }
      if (part.type === "limb") {
        const { limb, start, end, goal, on, alternatives } = part.props;
        const a = times.get(start), b = times.get(end);
        if (a === undefined || b === undefined || a > b)
          return motionFailure("motion.fit", "timing", row.action, "two ordered limb instants",
            "The limb goal window cannot be bound.");
        if (a > row.interval.end) continue;
        if (!bindFit(limb)) return motionFailure("motion.fit", "reference", limb,
          "an articulated joint chain", "This rig lacks the requested chain.");
        if (on || alternatives || goal.clear?.length || goal.supports?.length || goal.restsOwn?.length ||
            goal.freedom || goal.elbow || (goal.limits?.length && !goal.rotation))
          return motionFailure("motion.fit", "service", limb, "a supported world goal",
            "This fit needs a carrier, shared branch, clearance or contact solver.");
        holds.push({ limb, start: a, end: Math.min(row.interval.end, b), action: row.action,
          goal: goal.touch ? { ...goal, reach: "exact" } : goal });
        continue;
      }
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
        if (keys.start > row.interval.end) continue;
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
  return { success: true, value: bind(subject, rig, tracks, contacts, walk, holds, fits) };
}

function bind(
  subject: Reader.ISubject,
  rig: IRig | undefined,
  tracks: readonly { keys: Keys; stop: number }[],
  contacts: readonly Reader.IContact[],
  walk: readonly Walk[],
  holds: readonly Hold[],
  fits: ReadonlyMap<AutoMovieHumanLimb, Fit>,
) {
  const times = new Set<number>();
  const rates = new Map<Bone, number>();
  let speed = 0, spin = 0;
  let continuous = !walk.length && !holds.length;
  const footfalls = walk.flatMap(({ row, track, offset, stop }) => track.footfalls
    .filter(({ time }) => row.entry + (offset + time) <= stop)
    .map(({ side, point, velocity, time }, i): Reader.IFootfall => ({
    id: JSON.stringify([subject.id, row.action, row.occurrence.path, row.occurrence.iterations, i]),
    performer: subject.id, filmSecond: row.entry + (offset + time), point, velocity, foot: side === "left" ? "leftFoot" : "rightFoot",
  })));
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
    let placedAt = -Infinity;
    const joints = new Map<Bone, IAutoMovieJointPose>();
    for (const { keys, stop } of tracks) {
      if (second < keys.start || (second === keys.start && left)) continue;
      const sample = keys.read(Math.min(second, stop), second <= stop && left);
      if (sample.frame) {
        pose = second > stop || (second === stop && !left)
          ? { ...sample, velocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 } } : sample;
        placedAt = keys.start;
      }
      for (const joint of sample.joints) joints.set(joint.bone, joint);
    }
    let walking: Walk | undefined;
    for (const segment of walk) {
      if (segment.start > second || (segment.start === second && left)) break;
      walking = segment;
    }
    if (walking && placedAt >= walking.start) walking = undefined;
    const time = walking ? Math.min(second, walking.stop) : second;
    const current = walking?.track.at(walking.knots.get(time) ?? time - walking.start);
    const route = walking && current && (second > walking.stop || (second === walking.stop && !left))
      ? { ...current, velocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 } } : current;
    if (route) for (const joint of route.joints) joints.set(joint.bone, joint);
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
    const limbs: Reader.ILimb[] = [];
    const errors: IAutoMovieCompilerFinding[] = [];
    function apply(action: string, limb: AutoMovieHumanLimb, goal: Goal) {
      if (!bones || !rig?.skeleton) return;
      const base = motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
      const result = fits.get(limb)!(route?.root ?? pose?.frame ?? subject.root, base, bones, goal, action);
      if (!result.success) errors.push(...result.errors.map((error) => ({ ...error,
        location: { subject: subject.id, filmTime: second } })));
      if (!result.value) return;
      limbs.push(result.value.observation);
      bones = result.value.bones;
      motion = { pose: result.value.pose, expression: motion?.expression ?? null };
    }
    if (route && walking) for (const limb of ["leftLeg", "rightLeg"] as const) {
      const goal = route.limbs[limb];
      if (goal) apply(walking.row.action, limb, goal);
    }
    for (const hold of holds) if ((hold.start < second || (hold.start === second && !left)) &&
        (second < hold.end || (second === hold.end && left) || (hold.start === hold.end && second === hold.start)))
      apply(hold.action, hold.limb, hold.goal);
    return { pose, bones, motion, route, limbs, errors };
  }
  return { at, contacts, footfalls, animated: tracks.length + holds.length + walk.length > 0,
    groupMotion: continuous ? { times: [...times].sort((a, b) => a - b), speed, spin, joints: rates } : null };
}
