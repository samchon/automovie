import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Point,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import { prepareArmPath } from "../human-action/prepareArmPath";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareDigitSolver } from "../human-digit/prepareDigitSolver";
import { digitChains } from "../human-hand/digitChains";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { goalFrame } from "../human-goals/goalFrame";
import { handSite } from "../human-goals/handSite";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IScoreClock } from "./IScoreClock";

interface IKey {
  readonly contact: IScoreClock.IContact;
  readonly point: Point;
  readonly up: Point;
}

const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const pitch = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
const CLEAR_LIMIT = 0.005;
const STRUM_HOVER = 0.015;

/** Build a surface-aligned basis with +Y along `up` and +Z projected along `heading`. */
function surfaceBasis(up: Point, heading: Point, fallback: Rotation): Rotation {
  const nLen = V.length(up);
  if (!(nLen > 1e-6)) return fallback;
  const n = V.scale(up, 1 / nLen);
  const proj = V.addScaled(heading, n, -V.dot(heading, n));
  const pLen = V.length(proj);
  if (!(pLen > 1e-6)) return fallback;
  const fwd = V.scale(proj, 1 / pLen);
  const along = V.cross(n, fwd);
  if (!(V.length(along) > 1e-6)) return fallback;
  return Transform.facing({ x: 0, y: 0, z: 0 }, n, along).rotation;
}

/** Measure the worst arm-to-body self-penetration for a posed arm. */
function measureSelfDepth(
  compare: ReturnType<typeof preparePairs> | undefined,
  bones: NonNullable<Reader.ISubject["bones"]>,
): number {
  if (!compare) return 0;
  const frames = new Map<string, Frame>();
  for (const bone of bones) if (bone) frames.set(bone.bone, Rigid.bone(bone));
  return compare(frames)?.depth ?? Infinity;
}

/** Bind the played material points once. The reader only locates and evaluates a joint curve. */
export function prepareScore(
  context: IGoalContext, row: Reader.IAction, score: IScoreClock,
): Result<{ arms: IGoalTrack[]; contacts: Reader.IContact[] }, Finding, null> {
  const arms: IGoalTrack[] = [], contacts: Reader.IContact[] = [];
  const { performer, action, interval: { start, end } } = row;
  const rig = context.rigs.get(performer);
  const trackStart = start + score.start;
  const trackEnd = score.returnEnd === undefined ? end : Math.min(end, start + score.returnEnd);
  const entered = context.base(performer, { filmSecond: trackStart });
  const { prop } = score;
  if (!rig?.resolve || !rig.skeleton || !entered?.bones)
    return motionFailure("motion.hand", "reference", performer, "a posed hand", "The player has no resolved skeleton.");
  const resolve = rig.resolve;
  const opening = entered.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
  const exit = score.returnEnd === undefined ? undefined
    : context.base(performer, { filmSecond: trackEnd, side: "left" });
  const body = rig.geometry ?? rig.segments ?? rig.profile;
  let solvedLeft: ((second: number, base: IAutoMoviePose, root: Frame) => ReturnType<ReturnType<typeof prepareArmPath>>) | undefined;
  for (const side of ["left", "right"] as const) {
    const notes = score.contacts.filter((key) => key.side === side);
    if (!notes.length) continue;
    const limb = `${side}Arm` as const;
    const fit = prepareLimbFit(rig, limb);
    const wristIndex = Index[`${side}Hand`], shoulderIndex = Index[`${side}UpperArm`];
    const elbowIndex = Index[`${side}LowerArm`];
    if (!fit || !entered.bones[wristIndex] || !entered.bones[shoulderIndex] || !entered.bones[elbowIndex])
      return motionFailure("motion.hand", "reference", side, "a complete arm", "The playing arm is missing.");
    const sign = side === "left" ? 1 : -1;
    const armBones = new Set<string>([`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`,
      ...Object.values(digitChains(side)).flat()]);
    const compare = body ? preparePairs(body, null, armBones, true) : undefined;
    const digits = new Set<AutoMovieHumanoidBone>();
    const times = new Set<number>();
    const hoverTimes = new Map<number, { contact: IScoreClock.IContact; offset: number }[]>();
    for (const key of notes) {
      const region: AutoMovieHumanoidRegion = `${key.digit}${side === "left" ? "Left" : "Right"}`;
      const tip = rig.sites.get(region);
      if (!tip) return motionFailure("motion.hand", "reference", key.digit, "a measured tip", "The finger has no material site.");
      const cStart = start + (key.drive || key.travel > 0 ? key.touch : key.down);
      const cEnd = start + (key.drive || key.travel > 0 ? key.rest : key.lift);
      if (cStart <= end) contacts.push({
        performer, action, start: cStart, end: Math.min(end, cEnd), counterpart: prop,
        kind: "bear", load: 0, part: `${side}Hand`, region,
        support: { kind: "prop", subject: prop, point: key.site, carries: false },
      });
      if (key.drive || key.travel > 0) {
        times.add(key.touch);
        times.add(key.down);
        if (key.lift > key.down) times.add(key.lift);
        times.add(key.rest);
      } else {
        times.add(key.down);
        if (key.lift > key.down) times.add(key.lift);
        if (key.strum) {
          for (const t of [key.strum.start, key.strum.end]) {
            times.add(t);
            const list = hoverTimes.get(t) ?? [];
            list.push({ contact: key, offset: STRUM_HOVER });
            hoverTimes.set(t, list);
          }
        }
      }
    }
    const sortedTimes = [...times].filter((t) => start + t <= trackEnd + 1e-12).sort((a, b) => a - b);
    const cache = new Map<string, { pose: IAutoMoviePose; choice: readonly [number, number, number, number] }>();
    let lastChoice: readonly [number, number, number, number] | undefined;
    const keys: { time: number; pose: IAutoMoviePose; root: Frame }[] = [];
    for (const time of sortedTimes) {
      const filmSecond = start + time;
      const instant: Reader.IInstant = { filmSecond };
      const actor = context.base(performer, instant);
      if (!actor?.bones)
        return motionFailure("motion.hand", "reference", performer, "a posed carrier at the score instant",
          "The player has no base pose at this note.");
      const actorBasePose = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
      const otherSample = side === "right" && solvedLeft ? solvedLeft(filmSecond, actorBasePose, actor.root) : undefined;
      const actorPose = otherSample?.pose ?? actorBasePose;
      const actorBones = otherSample?.bones ?? actor.bones;
      const wrist = actorBones[wristIndex]!, shoulder = actorBones[shoulderIndex]!, elbow = actorBones[elbowIndex]!;
      const relative = Rigid.prepareRelative(Rigid.bone(wrist));
      const group: IKey[] = [];
      const seenDigits = new Set<string>();
      for (const key of notes) {
        const active = key.drive || key.travel > 0
          ? time >= key.touch && time <= key.rest
          : time >= key.down && time <= key.lift;
        if (!active) continue;
        const frame = goalFrame(context, { type: "site", entity: prop, site: key.site }, instant, actor);
        if (!frame.success) return frame;
        const up = Q.rotateVector(frame.value.rotation, { x: 0, y: 1, z: 0 });
        let point = frame.value.position;
        if (key.fret) {
          const fret = goalFrame(context, { type: "site", entity: prop, site: "fret" + key.fret }, instant, actor);
          if (!fret.success) return fret;
          const axis = Q.rotateVector(frame.value.rotation, { x: 1, y: 0, z: 0 });
          const normal = Q.rotateVector(fret.value.rotation, { x: 0, y: 0, z: 1 });
          const dot = V.dot(axis, normal);
          if (!dot) return motionFailure("motion.hand", "affordance", key.site, "a crossing fret", "The string misses the fret.");
          point = V.addScaled(point, axis, V.dot(V.subtract(fret.value.position, point), normal) / dot);
        } else if (!key.drive && key.travel > 0) {
          let depth = 0;
          if (time >= key.down && time <= key.lift) depth = 1;
          else if (time > key.touch && time < key.down) depth = (time - key.touch) / (key.down - key.touch);
          else if (time > key.lift && time < key.rest) depth = (key.rest - time) / (key.rest - key.lift);
          if (depth > 0) point = V.addScaled(point, up, -key.travel * depth);
        }
        if (!seenDigits.has(key.digit)) {
          seenDigits.add(key.digit);
          group.push({ contact: key, point, up });
        }
      }
      if (!group.length) {
        const hovers = hoverTimes.get(time);
        if (hovers?.length) {
          const chosen = time <= hovers[0]!.contact.down ? hovers[0]! : hovers[hovers.length - 1]!;
          const frame = goalFrame(context, { type: "site", entity: prop, site: chosen.contact.site }, instant, actor);
          if (!frame.success) return frame;
          const up = Q.rotateVector(frame.value.rotation, { x: 0, y: 1, z: 0 });
          group.push({ contact: chosen.contact, point: V.addScaled(frame.value.position, up, chosen.offset), up });
        }
      }
      if (!group.length) continue;
      const first = group[0]!;
      const id = JSON.stringify([actor.root, group.map(({ contact, point }) => [contact.digit, point]), lastChoice]);
      const cached = cache.get(id);
      let solution = cached?.pose;
      if (solution && side === "right" && solvedLeft && compare) {
        const merged: IAutoMoviePose = {
          ...actorPose,
          joints: [
            ...actorPose.joints.filter((j) => !armBones.has(j.bone)),
            ...solution.joints.filter((j) => armBones.has(j.bone)),
          ],
        };
        if (measureSelfDepth(compare, resolve(merged)) > CLEAR_LIMIT) solution = undefined;
      }
      if (solution && cached) lastChoice = cached.choice;
      if (!solution) {
        const tip = rigSite(rig, actorBones, handSite(side, first.contact.digit))!;
        const offset = relative(tip).position;
        const solvers: { solve: NonNullable<ReturnType<typeof prepareDigitSolver>["value"]>; point: Point }[] = [];
        for (const other of group.slice(1)) {
          const solver = prepareDigitSolver(rig, side, other.contact.digit, 0.001);
          if (!solver.success) return solver;
          solvers.push({ solve: solver.value, point: other.point });
        }
        const heading0 = Q.rotateVector(actor.root.rotation, { x: 0, y: 0, z: 1 });
        const basis = surfaceBasis(first.up, heading0, actor.root.rotation);
        const poles = [
          Rigid.preparePoint(actor.root)(V.add(shoulder.worldPosition, { x: sign * 0.35, y: -0.55, z: 0.05 })),
          Rigid.preparePoint(actor.root)(V.add(shoulder.worldPosition, { x: sign * 0.55, y: -0.4, z: 0.12 })),
          Rigid.preparePoint(actor.root)(elbow.worldPosition),
          Rigid.preparePoint(actor.root)(V.add(shoulder.worldPosition, { x: 0, y: -1, z: 0 })),
        ];
        let bestPose: IAutoMoviePose | undefined;
        let bestDepth = Infinity;
        let bestDigitBones: AutoMovieHumanoidBone[] = [];
        let bestChoice: readonly [number, number, number, number] = [0, 0, 0, 0];
        const tryPose = (poleIndex: number, heading: number, tilt: number, turn: number): boolean => {
          const bend = poles[poleIndex]!;
          const rotation = Q.multiply(basis, Q.multiply(Q.multiply(yaw(heading - sign * 90),
            pitch(-tilt * sign)), roll(turn * sign)));
          const target = V.subtract(first.point, Q.rotateVector(rotation, offset));
          const result = fit(actor.root, actorPose, actorBones, { point: target, rotation, bend, reach: "exact",
            limits: [{ contact: offset, bound: 0.001 }] }, action);
          if (!result.success) return false;
          let pose = result.value.pose;
          const usedDigits: AutoMovieHumanoidBone[] = [];
          for (const { solve, point } of solvers) {
            const extra = solve({ ...pose, root: { translation: actor.root.position, rotation: actor.root.rotation,
              scale: { x: 1, y: 1, z: 1 } } }, point);
            if (!(extra.residual <= 0.001)) return false;
            const names = new Set(extra.joints.map(({ bone }) => bone));
            for (const bone of names) usedDigits.push(bone);
            pose = { ...pose, joints: [...pose.joints.filter(({ bone }) => !names.has(bone)), ...extra.joints] };
          }
          const bones = solvers.length ? resolve(pose) : result.value.bones;
          if (!group.every(({ contact, point }) => V.distance(point,
            Rigid.preparePoint(actor.root)(rigSite(rig, bones, handSite(side, contact.digit))!.position)) <= 0.001))
            return false;
          const depth = measureSelfDepth(compare, bones);
          if (depth < bestDepth) {
            bestDepth = depth;
            bestPose = pose;
            bestDigitBones = usedDigits;
            bestChoice = [poleIndex, heading, tilt, turn];
          }
          return depth <= CLEAR_LIMIT;
        };
        let done = lastChoice ? tryPose(lastChoice[0], lastChoice[1], lastChoice[2], lastChoice[3]) : false;
        if (!done) {
          const poleOrder = lastChoice
            ? [lastChoice[0], ...[0, 1, 2, 3].filter((p) => p !== lastChoice![0])]
            : [0, 1, 2, 3];
          const near = (values: readonly number[], target?: number) =>
            target === undefined ? values : [...values].sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
          const headings = near([0, 15, -15, 30, -30, 45, -45, 60, -60, 90, -90], lastChoice?.[1]);
          const tilts = near([0, 15, -15, 30, -30, 45, -45], lastChoice?.[2]);
          const turns = near([0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180], lastChoice?.[3]);
          poses: for (const turn of turns)
            for (const poleIndex of poleOrder)
              for (const heading of headings)
                for (const tilt of tilts)
                  if (tryPose(poleIndex, heading, tilt, turn)) {
                    done = true;
                    break poses;
                  }
        }
        if (!bestPose || bestDepth > CLEAR_LIMIT)
          return motionFailure("motion.hand", "reach", first.contact.site, "reachable played material points",
            "The player cannot place the indicated fingers on the score.", [action, side, first.contact.index]);
        for (const bone of bestDigitBones) digits.add(bone);
        solution = bestPose;
        lastChoice = bestChoice;
        cache.set(id, { pose: solution, choice: bestChoice });
      }
      keys.push({ time: filmSecond, pose: solution, root: actor.root });
    }
    const paths: ReturnType<typeof prepareArmPath>[] = [];
    const targets: { time: number; pose: IAutoMoviePose | undefined; root: Frame }[] = [...keys];
    if (score.returnEnd !== undefined) targets.push({ time: trackEnd, pose: exit?.motion?.pose, root: exit?.root ?? entered.root });
    else if (keys.length && keys[keys.length - 1]!.time < trackEnd)
      targets.push({ time: trackEnd, pose: keys[keys.length - 1]!.pose, root: keys[keys.length - 1]!.root });
    function clearSegment(
      from: number, to: number, a: IAutoMoviePose | undefined, b: IAutoMoviePose | undefined, root: Frame, depth = 0,
    ): ReturnType<typeof prepareArmPath>[] {
      const direct = prepareArmPath(side, rig!.resolve!, from, to, a, b, undefined, false, false, false, digits);
      if (!compare) return [direct];
      const fracs = [0.15, 0.3, 0.5, 0.7, 0.85] as const;
      const peersAt = (segStart: number, segEnd: number) => fracs.map((frac) => {
        const t = segStart + (segEnd - segStart) * frac;
        const base = context.base(performer, { filmSecond: t })?.motion?.pose ?? opening;
        return { t, peer: side === "right" && solvedLeft ? solvedLeft(t, base, root).pose : base };
      });
      const probe = (seg: ReturnType<typeof prepareArmPath>, samples: readonly { t: number; peer: IAutoMoviePose }[]) => {
        let worst = 0;
        for (const { t, peer } of samples) {
          worst = Math.max(worst, measureSelfDepth(compare, seg(t, peer, root).bones));
          if (worst > CLEAR_LIMIT && worst >= bestLimit) return worst;
        }
        return worst;
      };
      let bestLimit = Infinity;
      if (probe(direct, peersAt(from, to)) <= CLEAR_LIMIT) return [direct];
      // Swing the arm clear of the torso and seated legs at the midpoint
      // without reversing the wrist.
      const mid = (from + to) / 2;
      const baseMidRef = context.base(performer, { filmSecond: mid })?.motion?.pose ?? opening;
      const peerMid = side === "right" && solvedLeft ? solvedLeft(mid, baseMidRef, root).pose : baseMidRef;
      const baseMid = direct(mid, peerMid, root).pose;
      const s1Samples = peersAt(from, mid);
      const s2Samples = peersAt(mid, to);
      const upperBone = `${side}UpperArm` as const;
      const lowerBone = `${side}LowerArm` as const;
      const upper = baseMid.joints.find((j) => j.bone === upperBone) ?? { bone: upperBone, flexion: 0, abduction: 0, twist: 0 };
      const lower = baseMid.joints.find((j) => j.bone === lowerBone) ?? { bone: lowerBone, flexion: 0, abduction: 0, twist: 0 };
      const restJoints = baseMid.joints.filter((j) => j.bone !== upperBone && j.bone !== lowerBone);
      let bestPair: { s1: ReturnType<typeof prepareArmPath>; s2: ReturnType<typeof prepareArmPath>; lifted: IAutoMoviePose } | undefined;
      let bestWorst = Infinity;
      const twistBase = upper.twist ?? 0;
      const twists = [...new Set([twistBase, 0, -35, 35])];
      search: for (const abd of [25, 45, 70, 95])
        for (const flexDelta of [0, -25, 25])
          for (const elbowDelta of [0, 30, -30, 60])
            for (const twist of twists) {
              const lifted: IAutoMoviePose = {
                ...baseMid,
                joints: [
                  ...restJoints,
                  {
                    ...upper,
                    abduction: Math.min(110, Math.max(abd, (upper.abduction ?? 0) + abd)),
                    flexion: Math.max(-25, Math.min(130, (upper.flexion ?? 0) + flexDelta)),
                    twist,
                  },
                  { ...lower, flexion: Math.max(0, Math.min(135, (lower.flexion ?? 0) + elbowDelta)) },
                ],
              };
              const midDepth = measureSelfDepth(compare, rig!.resolve!(lifted));
              if (midDepth >= bestWorst) continue;
              const s1 = prepareArmPath(side, rig!.resolve!, from, mid, a, lifted, undefined, false, false, false, digits);
              const s2 = prepareArmPath(side, rig!.resolve!, mid, to, lifted, b, undefined, false, false, false, digits);
              bestLimit = bestWorst;
              const worst = Math.max(midDepth, probe(s1, s1Samples), probe(s2, s2Samples));
              if (worst < bestWorst) {
                bestWorst = worst;
                bestPair = { s1, s2, lifted };
              }
              if (worst <= CLEAR_LIMIT) break search;
            }
      if (!bestPair) return [direct];
      if (bestWorst <= CLEAR_LIMIT || depth >= 1) return [bestPair.s1, bestPair.s2];
      bestLimit = Infinity;
      return [
        ...(probe(bestPair.s1, s1Samples) <= CLEAR_LIMIT ? [bestPair.s1] : clearSegment(from, mid, a, bestPair.lifted, root, depth + 1)),
        ...(probe(bestPair.s2, s2Samples) <= CLEAR_LIMIT ? [bestPair.s2] : clearSegment(mid, to, bestPair.lifted, b, root, depth + 1)),
      ];
    }
    let from = trackStart, prior: IAutoMoviePose | undefined = opening;
    for (const { time, pose, root } of targets) {
      if (from < time) paths.push(...clearSegment(from, time, prior, pose, root));
      prior = pose;
      from = time;
    }
    function samplePath(second: number, pose: IAutoMoviePose, root: Frame) {
      let low = 0, high = paths.length - 1;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (second < paths[middle]!.end) high = middle;
        else low = middle + 1;
      }
      return paths[low]!(second, pose, root);
    }
    if (side === "left" && paths.length) solvedLeft = samplePath;
    arms.push({
      action, performer, limb, start: trackStart, end: trackEnd,
      bearing: digits.size > 0 || undefined,
      pickup: paths.length ? (second, pose, root) => samplePath(second, pose, root) : undefined,
      at(instant, owner) {
        if (!paths.length || !owner.bones) return { success: true, value: null };
        const base = owner.motion?.pose ?? { skeleton: rig.skeleton!.id, root: null, joints: [] };
        const sampled = samplePath(Math.min(trackEnd, Math.max(trackStart, instant.filmSecond)), base, owner.root);
        return { success: true, value: digits.size > 0
          ? { ...sampled.goal, fitted: { pose: sampled.pose, bones: sampled.bones } }
          : sampled.goal };
      },
    });
  }
  return { success: true, value: { arms, contacts } };
}
