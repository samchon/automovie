import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryJointRomOperations as JointRom,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieVector3 as Point,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieQuaternion as Rotation,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import { enteredLimbPole } from "../human-action/enteredLimbPole";
import { prepareArmPath } from "../human-action/prepareArmPath";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareDigitSolver } from "../human-digit/prepareDigitSolver";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { goalFrame } from "../human-goals/goalFrame";
import { handSite } from "../human-goals/handSite";
import { digitChains } from "../human-hand/digitChains";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IScoreClock } from "./IScoreClock";

interface IKey {
  readonly contact: IScoreClock.IContact;
  readonly point: Point;
  readonly up: Point;
}

const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const pitchLocal = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
const rollLocal = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
// Reserve half the permitted skin compression for each of two moving arms.
const CLEAR_LIMIT = Tolerance.FILM_SELF / 2;
const CLEAR_FRACS = [
  0.08, 0.16, 0.25, 0.33, 0.42, 0.5, 0.58, 0.67, 0.75, 0.84, 0.92,
] as const;
// Fallback wrist attitudes [yawOutwardDeg, archPitchDeg, rollDeg] pivoted
// about the pinned fingertip when flat-palm poses violate ROM or self-clearance.
// Try lifting an idle peer arm before gentle wrist pivots, and wider turns last.
const GENTLE_ATTITUDES: readonly (readonly [number, number, number])[] = [
  [8, 0, 0],
  [-8, 0, 0],
  [0, 10, 0],
  [0, -12, 0],
  [0, 0, -10],
  [0, 0, 10],
  [15, 0, 0],
  [-15, 0, 0],
  [0, 18, 0],
  [0, -22, 0],
  [12, 12, 0],
  [-12, 12, 0],
  [12, -15, 0],
  [-12, -15, 0],
  [12, 12, -12],
  [12, 12, 12],
  [0, -18, -12],
  [0, -18, 12],
];
const WIDE_ATTITUDES: readonly (readonly [number, number, number])[] = [
  [30, 0, 0],
  [45, 0, 0],
  [60, 0, 0],
  [-30, 0, 0],
  [-45, 0, 0],
  [-60, 0, 0],
  [0, 30, 0],
  [0, 45, 0],
  [0, 60, 0],
  [0, -30, 0],
  [0, -45, 0],
  [0, -60, 0],
  [0, 0, -25],
  [0, 0, -45],
  [0, 0, 25],
  [0, 0, 45],
  [25, 25, 0],
  [35, 30, 0],
  [25, 45, 0],
  [45, 35, 0],
  [-25, 25, 0],
  [25, -25, 0],
  [-25, -25, 0],
  [35, -35, 0],
  [-35, -35, 0],
  [45, -45, 0],
  [-45, -45, 0],
  [60, -30, 0],
  [-60, -30, 0],
  [0, -30, -25],
  [0, -30, 25],
  [0, -45, -25],
  [0, -45, 25],
  [20, -35, -20],
  [-20, -35, 20],
  [20, -35, 20],
  [-20, -35, -20],
  [30, -50, -20],
  [-30, -50, 20],
  [0, -60, -20],
  [0, -60, 20],
  [25, 25, -20],
  [35, 35, -25],
  [25, 25, 20],
  [35, 35, 25],
  [45, 45, -30],
  [45, 45, 30],
  [0, 35, -25],
  [0, 35, 25],
];

/** Bind the played material points once. The reader only locates and evaluates a joint curve. */
export function prepareScore(
  context: IGoalContext, row: Reader.IAction, score: IScoreClock,
): Result<{ arms: IGoalTrack[]; contacts: Reader.IContact[] }, Finding, null> {
  const arms: IGoalTrack[] = [], contacts: Reader.IContact[] = [];
  const { performer, action, interval: { start, end } } = row;
  const rig = context.rigs.get(performer);
  const trackStart = start + score.start;
  const trackEnd = score.returnEnd === undefined
    ? end
    : Math.min(end, start + score.returnEnd);
  const entered = context.base(performer, { filmSecond: trackStart });
  const { prop } = score;
  if (!rig?.resolve || !rig.skeleton || !entered?.bones)
    return motionFailure("motion.hand", "reference", performer, "a posed hand", "The player has no resolved skeleton.");
  const resolve = rig.resolve;
  const opening = entered.motion?.pose ??
    { skeleton: rig.skeleton.id, root: null, joints: [] };
  const exit = score.returnEnd === undefined
    ? undefined
    : context.base(performer, { filmSecond: trackEnd, side: "left" });
  const body = rig.geometry ?? rig.segments ?? rig.profile;
  const frameScratch = new Map<string, Frame>();
  let solvedLeft: ((
    second: number,
    base: IAutoMoviePose,
    root: Frame,
  ) => ReturnType<ReturnType<typeof prepareArmPath>>) | undefined;
  let clearLeftAt: ((
    second: number,
    peerPose: IAutoMoviePose,
    root: Frame,
    priorKeys: readonly { time: number; pose: IAutoMoviePose; root: Frame }[],
  ) => boolean) | undefined;
  for (const side of ["left", "right"] as const) {
    const notes = score.contacts.filter((key) => key.side === side);
    if (!notes.length) continue;
    const limb = `${side}Arm` as const;
    const fit = prepareLimbFit(rig, limb);
    const wristIndex = Index[`${side}Hand`], shoulderIndex = Index[`${side}UpperArm`];
    const elbowIndex = Index[`${side}LowerArm`];
    if (
      !fit ||
      !entered.bones[wristIndex] ||
      !entered.bones[shoulderIndex] ||
      !entered.bones[elbowIndex]
    )
      return motionFailure("motion.hand", "reference", side, "a complete arm", "The playing arm is missing.");
    const sign = side === "left" ? 1 : -1;
    // The rest fingers run along lateral X.
    const along = yaw(-sign * 90);
    const upperBone = `${side}UpperArm` as const;
    const lowerBone = `${side}LowerArm` as const;
    const upperLimits = rig.skeleton.bones.find((item) => item.bone === upperBone)?.constraint ??
      Rom[upperBone];
    const lowerLimits = rig.skeleton.bones.find((item) => item.bone === lowerBone)?.constraint ??
      Rom[lowerBone];
    const scanUpper = upperLimits
      ? JointRom.prepareScanJointRom(upperBone, upperLimits)
      : undefined;
    const scanLower = lowerLimits
      ? JointRom.prepareScanJointRom(lowerBone, lowerLimits)
      : undefined;
    const withinArmRom = (
      uJoint: IAutoMovieJointPose,
      lJoint: IAutoMovieJointPose,
    ): boolean => {
      let exceeded = false;
      scanUpper?.(uJoint, (_axis, _actual, excess) => {
        if (excess > JointRom.ROM_TOLERANCE) exceeded = true;
      });
      if (exceeded) return false;
      scanLower?.(lJoint, (_axis, _actual, excess) => {
        if (excess > JointRom.ROM_TOLERANCE) exceeded = true;
      });
      return !exceeded;
    };
    const digitSolvers = new Map<IScoreClock.IContact["digit"], ReturnType<typeof prepareDigitSolver>>();
    const armBones = new Set<string>([
      `${side}UpperArm`,
      `${side}LowerArm`,
      `${side}Hand`,
      ...Object.values(digitChains(side)).flat(),
    ]);
    const compare = body ? preparePairs(body, null, armBones, true) : undefined;
    const digits = new Set<AutoMovieHumanoidBone>();
    const times = new Set<number>();
    const hoverTimes = new Map<number, { contact: IScoreClock.IContact; offset: number }[]>();
    for (const key of notes) {
      const region: AutoMovieHumanoidRegion = `${key.digit}${side === "left" ? "Left" : "Right"}`;
      const tip = rig.sites.get(region);
      if (!tip)
        return motionFailure("motion.hand", "reference", key.digit, "a measured tip", "The finger has no material site.");
      const cStart = start +
        (key.drive || key.travel > 0 ? key.touch : key.down);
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
            // The lifted point must clear both contact uncertainty and skin compression.
            list.push({
              contact: key,
              offset: Tolerance.FILM_SITE + Tolerance.FILM_SELF,
            });
            hoverTimes.set(t, list);
          }
        }
      }
    }
    const sortedTimes = [...times].filter((t) => start + t <= trackEnd + 1e-12).sort(
      (a, b) => a - b,
    );
    let lastChoice: Rotation | undefined;
    let lastElbow: Point | undefined;
    let lastUpper: { flexion: number; abduction: number; twist: number } | undefined;
    const poseComfort = (
      pose: IAutoMoviePose,
    ): { cost: number; comfortable: boolean } => {
      const u = pose.joints.find((j) => j.bone === upperBone);
      const l = pose.joints.find((j) => j.bone === lowerBone);
      const uf = u?.flexion ?? 0, ua = u?.abduction ?? 0, ut = u?.twist ?? 0;
      const lf = l?.flexion ?? 0;
      const awkward = Math.max(0, ua - 65) * 4 +
        Math.max(0, Math.abs(ut) - 90) * 2 +
        Math.max(0, 10 - lf) * 3;
      const jump = lastUpper
        ? Math.abs(uf - lastUpper.flexion) + Math.abs(ua - lastUpper.abduction) + Math.abs(ut - lastUpper.twist)
        : 0;
      const comfortable = ua <= 75 && Math.abs(ut) <= 95 && lf >= 8 &&
        (!lastUpper || (Math.abs(uf - lastUpper.flexion) <= 55 &&
          Math.abs(ua - lastUpper.abduction) <= 55 && Math.abs(ut - lastUpper.twist) <= 55));
      return { cost: awkward + jump, comfortable };
    };
    const keys: { time: number; pose: IAutoMoviePose; root: Frame }[] = [];
    for (const time of sortedTimes) {
      const filmSecond = start + time;
      const instant: Reader.IInstant = { filmSecond };
      const actor = context.base(performer, instant);
      if (!actor?.bones)
        return motionFailure("motion.hand", "reference", performer, "a posed carrier at the score instant",
          "The player has no base pose at this note.");
      const actorBasePose = actor.motion?.pose ??
        { skeleton: rig.skeleton.id, root: null, joints: [] };
      const otherSample = side === "right" && solvedLeft
        ? solvedLeft(filmSecond, actorBasePose, actor.root)
        : undefined;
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
        const frame = goalFrame(
          context,
          { type: "site", entity: prop, site: key.site },
          instant,
          actor,
        );
        if (!frame.success) return frame;
        const up = Q.rotateVector(frame.value.rotation, { x: 0, y: 1, z: 0 });
        let point = frame.value.position;
        if (key.fretSite) {
          const fret = goalFrame(
            context,
            { type: "site", entity: prop, site: key.fretSite },
            instant,
            actor,
          );
          if (!fret.success) return fret;
          const axis = Q.rotateVector(frame.value.rotation, {
            x: 1,
            y: 0,
            z: 0,
          });
          const normal = Q.rotateVector(fret.value.rotation, {
            x: 0,
            y: 0,
            z: 1,
          });
          const dot = V.dot(axis, normal);
          if (!dot)
            return motionFailure("motion.hand", "affordance", key.site, "a crossing fret", "The string misses the fret.");
          point =
            V.addScaled(point, axis, V.dot(V.subtract(fret.value.position, point), normal) / dot);
        } else if (!key.drive && key.travel > 0) {
          let depth = 0;
          if (time >= key.down && time <= key.lift) depth = 1;
          else if (time > key.touch && time < key.down)
            depth = (time -
            key.touch) / (key.down -
            key.touch);
          else if (time > key.lift && time < key.rest)
            depth = (key.rest -
            time) / (key.rest -
            key.lift);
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
          const chosen = time <= hovers[0]!.contact.down
            ? hovers[0]!
            : hovers[hovers.length - 1]!;
          const frame = goalFrame(
            context,
            { type: "site", entity: prop, site: chosen.contact.site },
            instant,
            actor,
          );
          if (!frame.success) return frame;
          const up = Q.rotateVector(frame.value.rotation, { x: 0, y: 1, z: 0 });
          group.push({
            contact: chosen.contact,
            point: V.addScaled(frame.value.position, up, chosen.offset),
            up,
          });
        }
      }
      if (!group.length) continue;
      const first = group[0]!;
      let solution: IAutoMoviePose | undefined;
      {
        const tip = rigSite(
          rig,
          actorBones,
          handSite(side, first.contact.digit),
        )!;
        const offset = relative(tip).position;
        const solvers: { solve: NonNullable<ReturnType<typeof prepareDigitSolver>["value"]>; point: Point }[] = [];
        for (const other of group.slice(1)) {
          let solver = digitSolvers.get(other.contact.digit);
          if (!solver) {
            solver = prepareDigitSolver(rig, side, other.contact.digit, 0.001);
            digitSolvers.set(other.contact.digit, solver);
          }
          if (!solver.success) return solver;
          solvers.push({ solve: solver.value, point: other.point });
        }
        const heading0 = Q.rotateVector(actor.root.rotation, {
          x: 0,
          y: 0,
          z: 1,
        });
        const basis = surfaceBasis(first.up, heading0, actor.root.rotation);
        const world = Rigid.preparePoint(actor.root);
        const proximal = world(shoulder.worldPosition);
        const entered = world(elbow.worldPosition);
        const outward = Q.rotateVector(actor.root.rotation, {
          x: sign,
          y: 0,
          z: 0,
        });
        const poles: Point[] = [];
        if (lastElbow) poles.push(lastElbow);
        const enteredPole = enteredLimbPole(
          { root: actor.root, bones: actorBones },
          limb,
        );
        if (enteredPole) poles.push(enteredPole);
        poles.push(entered);
        poles.push(
          V.addScaled(
            proximal,
            V.subtract(outward, first.up),
            V.distance(proximal, entered),
          ),
        );
        let bestPose: IAutoMoviePose | undefined;
        let bestDepth = Infinity;
        let bestCost = Infinity;
        let bestComfortable = false;
        let bestDigitBones: AutoMovieHumanoidBone[] = [];
        let bestChoice: Rotation | undefined;
        const tryPose = (bend: Point, rotation: Rotation): boolean => {
          const target = V.subtract(
            first.point,
            Q.rotateVector(rotation, offset),
          );
          const result = fit(
            actor.root,
            actorPose,
            actorBones,
            {
              point: target,
              rotation,
              bend,
              reach: "exact",
              limits: [{ contact: offset, bound: 0.001 }],
            },
            action,
          );
          if (!result.success) return false;
          let pose = result.value.pose;
          const usedDigits: AutoMovieHumanoidBone[] = [];
          for (const { solve, point } of solvers) {
            const extra = solve(
              {
                ...pose,
                root: {
                  translation: actor.root.position,
                  rotation: actor.root.rotation,
                  scale: { x: 1, y: 1, z: 1 },
                },
              },
              point,
            );
            if (extra.residual > 0.001) return false;
            const names = new Set(extra.joints.map(({ bone }) => bone));
            for (const bone of names) usedDigits.push(bone);
            pose =
              { ...pose, joints: [...pose.joints.filter(({ bone }) => !names.has(bone)), ...extra.joints] };
          }
          const bones = solvers.length ? resolve(pose) : result.value.bones;
          if (!group.every(({ contact, point }) => V.distance(point,
            world(rigSite(rig, bones, handSite(side, contact.digit))!.position)) <= 0.001))
            return false;
          const depth = measureSelfDepth(compare, bones, frameScratch);
          if (depth <= CLEAR_LIMIT) {
            const { cost, comfortable } = poseComfort(pose);
            if (bestDepth > CLEAR_LIMIT || cost < bestCost) {
              bestDepth = depth;
              bestCost = cost;
              bestComfortable = comfortable;
              bestPose = pose;
              bestDigitBones = usedDigits;
              bestChoice = rotation;
            }
            return comfortable;
          }
          if (depth < bestDepth) {
            bestDepth = depth;
            bestPose = pose;
            bestDigitBones = usedDigits;
            bestChoice = rotation;
          }
          return false;
        };
        // Align rest fingers with the surface tangent, shoulder ray or entered forearm.
        const flatBasis = Q.multiply(basis, along);
        const enteredWrist = Q.multiply(
          actor.root.rotation,
          wrist.worldRotation,
        );
        const chordBase = group.length >= 2
          ? alignChord(
              flatBasis,
              first.up,
              V.subtract(
                relative(rigSite(rig, actorBones, handSite(side, group[1]!.contact.digit))!).position,
                offset,
              ),
              V.subtract(group[1]!.point, first.point),
            )
          : undefined;
        const orientations: Rotation[] = lastChoice ? [lastChoice] : [];
        orientations.push(flatBasis);
        if (chordBase) orientations.push(chordBase);
        for (const point of [proximal, entered]) {
          const direction = V.subtract(first.point, point);
          orientations.push(
            Q.multiply(surfaceBasis(first.up, direction, basis), along),
          );
          if (V.length(V.cross(first.up, direction)) > 0) {
            const normal = V.cross(direction, V.cross(first.up, direction));
            orientations.push(
              Q.multiply(
                surfaceBasis(V.normalize(normal), direction, basis),
                along,
              ),
            );
          }
        }
        poses: for (const rotation of orientations)
          for (const bend of poles) if (tryPose(bend, rotation)) break poses;
        // Prefer lifting an idle left arm so the active right hand keeps its
        // smooth wrist attitude across short keystrokes; fall back to gentle
        // wrist pivots, entered-wrist attitude, and wider turns only when needed.
        if (
          (!bestPose ||
          bestDepth > CLEAR_LIMIT) &&
          side === "right" &&
          clearLeftAt &&
          otherSample
        ) {
          // If the idle left arm occupies the right hand's key zone, solve the
          // right hand against the body alone and lift the idle left segment.
          let bodyPose: IAutoMoviePose | undefined;
          let bodyDepth = Infinity;
          let bodyDigits: AutoMovieHumanoidBone[] = [];
          let bodyChoice: Rotation | undefined;
          const tryBody = (bend: Point, rotation: Rotation): boolean => {
            const target = V.subtract(
              first.point,
              Q.rotateVector(rotation, offset),
            );
            const result = fit(
              actor.root,
              actorBasePose,
              actor.bones!,
              {
                point: target,
                rotation,
                bend,
                reach: "exact",
                limits: [{ contact: offset, bound: 0.001 }],
              },
              action,
            );
            if (!result.success) return false;
            let pose = result.value.pose;
            const usedDigits: AutoMovieHumanoidBone[] = [];
            for (const { solve, point } of solvers) {
              const extra = solve(
                {
                  ...pose,
                  root: {
                    translation: actor.root.position,
                    rotation: actor.root.rotation,
                    scale: { x: 1, y: 1, z: 1 },
                  },
                },
                point,
              );
              if (extra.residual > 0.001) return false;
              const names = new Set(extra.joints.map(({ bone }) => bone));
              for (const bone of names) usedDigits.push(bone);
              pose =
                { ...pose, joints: [...pose.joints.filter(({ bone }) => !names.has(bone)), ...extra.joints] };
            }
            const bones = solvers.length ? resolve(pose) : result.value.bones;
            if (!group.every(({ contact, point }) => V.distance(point,
              world(rigSite(rig, bones, handSite(side, contact.digit))!.position)) <= 0.001))
              return false;
            const depth = measureSelfDepth(compare, bones, frameScratch);
            if (depth < bodyDepth) {
              bodyDepth = depth;
              bodyPose = pose;
              bodyDigits = usedDigits;
              bodyChoice = rotation;
            }
            return depth <= CLEAR_LIMIT;
          };
          bodyLoop: for (const rotation of orientations)
            for (const bend of poles)
              if (tryBody(bend, rotation)) break bodyLoop;
          if (
            bodyPose &&
            bodyDepth <= CLEAR_LIMIT &&
            clearLeftAt(filmSecond, bodyPose, actor.root, keys)
          ) {
            const combined = solvedLeft!(filmSecond, bodyPose, actor.root);
            const combinedDepth = measureSelfDepth(
              compare,
              combined.bones,
              frameScratch,
            );
            if (combinedDepth <= CLEAR_LIMIT) {
              bestPose = bodyPose;
              bestDepth = combinedDepth;
              bestDigitBones = bodyDigits;
              bestChoice = bodyChoice;
            }
          }
        }
        const tryAttitudes = (
          table: readonly (readonly [number, number, number])[],
          pivotBase: Rotation,
        ): void => {
          const upTurn = Q.prepareAxisAngle(first.up);
          for (let i = 0; i < table.length; ++i) {
            const [yDeg, pDeg, rDeg] = table[i]!;
            let candidate = yDeg !== 0
              ? Q.multiply(upTurn(-sign * yDeg), pivotBase)
              : pivotBase;
            if (pDeg !== 0)
              candidate = Q.multiply(candidate, pitchLocal(-sign * pDeg));
            if (rDeg !== 0) candidate = Q.multiply(candidate, rollLocal(rDeg));
            for (const bend of poles) if (tryPose(bend, candidate)) return;
          }
        };
        const primaryBase = lastChoice ?? bestChoice ?? flatBasis;
        if (!bestPose || bestDepth > CLEAR_LIMIT || !bestComfortable)
          tryAttitudes(GENTLE_ATTITUDES, primaryBase);
        if (
          (!bestPose ||
          bestDepth > CLEAR_LIMIT ||
          !bestComfortable) &&
          chordBase
        )
          tryAttitudes(GENTLE_ATTITUDES, chordBase);
        if (!bestPose || bestDepth > CLEAR_LIMIT) {
          const direct = alignOffset(
            offset,
            V.subtract(first.point, proximal),
            first.up,
            flatBasis,
          );
          for (const bend of poles) if (tryPose(bend, direct)) break;
        }
        if (!bestPose || bestDepth > CLEAR_LIMIT) {
          for (const bend of poles) if (tryPose(bend, enteredWrist)) break;
        }
        if (!bestPose || bestDepth > CLEAR_LIMIT || !bestComfortable)
          tryAttitudes(WIDE_ATTITUDES, primaryBase);
        if (
          (!bestPose ||
          bestDepth > CLEAR_LIMIT ||
          !bestComfortable) &&
          chordBase
        )
          tryAttitudes(WIDE_ATTITUDES, chordBase);
        if (!bestPose || bestDepth > CLEAR_LIMIT)
          return motionFailure("motion.hand", "reach", first.contact.site, "reachable played material points",
            "The player cannot place the indicated fingers on the score.", [action, side, first.contact.index]);
        for (const bone of bestDigitBones) digits.add(bone);
        solution = bestPose;
        lastChoice = bestChoice;
        const solvedUpper = bestPose.joints.find((j) => j.bone === upperBone);
        if (solvedUpper) {
          lastUpper = {
            flexion: solvedUpper.flexion ?? 0,
            abduction: solvedUpper.abduction ?? 0,
            twist: solvedUpper.twist ?? 0,
          };
        }
        const solvedElbow = resolve(bestPose)[elbowIndex];
        if (solvedElbow) lastElbow = world(solvedElbow.worldPosition);
      }
      keys.push({ time: filmSecond, pose: solution, root: actor.root });
    }
    const paths: ReturnType<typeof prepareArmPath>[] = [];
    const targets: { time: number; pose: IAutoMoviePose | undefined; root: Frame }[] = [
      ...keys,
    ];
    if (score.returnEnd !== undefined)
      targets.push({ time: trackEnd, pose: exit?.motion?.pose, root: exit?.root ?? entered.root });
    else if (keys.length && keys[keys.length - 1]!.time < trackEnd)
      targets.push({ time: trackEnd, pose: keys[keys.length - 1]!.pose, root: keys[keys.length - 1]!.root });
    const otherDownTimes: number[] = side === "right" && solvedLeft
      ? score.contacts.filter((c) => c.side === "left").map(
          (c) => start + c.down,
        )
      : [];
    function clearSegment(
      from: number, to: number, a: IAutoMoviePose | undefined, b: IAutoMoviePose | undefined, root: Frame, depth = 0,
    ): ReturnType<typeof prepareArmPath>[] {
      const direct = prepareArmPath(
        side,
        rig!,
        from,
        to,
        a,
        b,
        undefined,
        false,
        false,
        false,
        digits,
      );
      if (!compare) return [direct];
      const peersAt = (segStart: number, segEnd: number) => {
        const samples: { t: number; peer: IAutoMoviePose }[] = CLEAR_FRACS.map(
          (frac) => {
            const t = segStart + (segEnd - segStart) * frac;
            const base = context.base(performer, { filmSecond: t })?.motion?.pose ?? opening;
            return {
              t,
              peer: side === "right" && solvedLeft
                ? solvedLeft(t, base, root).pose
                : base,
            };
          },
        );
        // Include exact 48 Hz film-audit grid instants on longer arcs so a
        // fast sweep cannot dip between fractional probe samples.
        const firstTick = Math.floor(segStart * 48) + 1;
        const lastTick = Math.ceil(segEnd * 48) - 1;
        for (let tick = firstTick; tick <= lastTick; ++tick) {
          const t = tick / 48;
          if (t > segStart + 1e-6 && t < segEnd - 1e-6) {
            const base = context.base(performer, { filmSecond: t })?.motion?.pose ??
              opening;
            samples.push({
              t,
              peer: side === "right" && solvedLeft
                ? solvedLeft(t, base, root).pose
                : base,
            });
          }
        }
        for (let i = 0; i < otherDownTimes.length; ++i) {
          const t = otherDownTimes[i]!;
          if (t > segStart && t < segEnd) {
            const base = context.base(performer, { filmSecond: t })?.motion?.pose ??
              opening;
            samples.push({ t, peer: solvedLeft!(t, base, root).pose });
          }
        }
        return samples;
      };
      const probe = (
        seg: ReturnType<typeof prepareArmPath>,
        samples: readonly { t: number; peer: IAutoMoviePose }[],
      ) => {
        let worst = 0;
        for (const { t, peer } of samples) {
          worst =
            Math.max(worst, measureSelfDepth(compare, seg(t, peer, root).bones, frameScratch));
          if (worst > CLEAR_LIMIT && worst >= bestLimit) return worst;
        }
        return worst;
      };
      let bestLimit = Infinity;
      const directDepth = probe(direct, peersAt(from, to));
      if (directDepth <= CLEAR_LIMIT) return [direct];
      // Swing the arm clear of the torso and seated legs at the midpoint
      // without reversing the wrist.
      const mid = (from + to) / 2;
      const baseMidRef = context.base(performer, { filmSecond: mid })?.motion?.pose ??
        opening;
      const peerMid = side === "right" && solvedLeft
        ? solvedLeft(mid, baseMidRef, root).pose
        : baseMidRef;
      const baseMid = direct(mid, peerMid, root).pose;
      const baseMidHand = rig!.resolve!(baseMid)[wristIndex]!.worldPosition;
      const s1Samples = peersAt(from, mid);
      const s2Samples = peersAt(mid, to);
      const upper = baseMid.joints.find((j) => j.bone === upperBone) ??
        { bone: upperBone, flexion: 0, abduction: 0, twist: 0 };
      const lower = baseMid.joints.find((j) => j.bone === lowerBone) ??
        { bone: lowerBone, flexion: 0, abduction: 0, twist: 0 };
      const restJoints = baseMid.joints.filter(
        (j) => j.bone !== upperBone && j.bone !== lowerBone,
      );
      let bestPair: { s1: ReturnType<typeof prepareArmPath>; s2: ReturnType<typeof prepareArmPath>; lifted: IAutoMoviePose } | undefined;
      let bestWorst = directDepth;
      const baseAngles = {
        abduction: upper.abduction ?? 0,
        flexion: upper.flexion ?? 0,
        elbow: lower.flexion ?? 0,
        twist: upper.twist ?? 0,
      };
      const limits = {
        abduction: upperLimits?.abduction,
        flexion: upperLimits?.flexion,
        elbow: lowerLimits?.flexion,
        twist: upperLimits?.twist,
      };
      const axes = ["abduction", "flexion", "elbow", "twist"] as const;
      // First search compact single-axis lifts in increasing angle tiers, then
      // compact two-axis lifts (e.g. abduction + elbow) before wide single-axis
      // swings, always choosing the smallest wrist detour that clears CLEAR_LIMIT.
      let bestClearDetour = Infinity;
      const tryCandidate = (candidate: typeof baseAngles): void => {
        const uJoint = {
          ...upper,
          abduction: candidate.abduction,
          flexion: candidate.flexion,
          twist: candidate.twist,
        };
        const lJoint = { ...lower, flexion: candidate.elbow };
        if (!withinArmRom(uJoint, lJoint)) return;
        const lifted: IAutoMoviePose = {
          ...baseMid,
          joints: [...restJoints, uJoint, lJoint],
        };
        const resolved = rig!.resolve!(lifted);
        const midDepth = measureSelfDepth(compare, resolved, frameScratch);
        if (midDepth > CLEAR_LIMIT) return;
        const detour = V.distance(
          resolved[wristIndex]!.worldPosition,
          baseMidHand,
        );
        if (detour >= bestClearDetour) return;
        const s1 = prepareArmPath(
          side,
          rig!,
          from,
          mid,
          a,
          lifted,
          undefined,
          false,
          false,
          false,
          digits,
        );
        const s2 = prepareArmPath(
          side,
          rig!,
          mid,
          to,
          lifted,
          b,
          undefined,
          false,
          false,
          false,
          digits,
        );
        bestLimit = CLEAR_LIMIT;
        const worst = Math.max(
          midDepth,
          probe(s1, s1Samples),
          probe(s2, s2Samples),
        );
        if (worst <= CLEAR_LIMIT) {
          bestClearDetour = detour;
          bestWorst = worst;
          bestPair = { s1, s2, lifted };
        }
      };
      const compactTiers: readonly (readonly number[])[] = [
        [4, -4],
        [8, -8],
        [14, -14],
        [22, -22],
        [32, -32],
        [44, -44],
        [58, -58],
      ];
      for (let ti = 0; ti < compactTiers.length; ++ti) {
        const deltas = compactTiers[ti]!;
        for (let ai = 0; ai < axes.length; ++ai) {
          const axis = axes[ai]!;
          const bounds = limits[axis];
          if (!bounds) continue;
          for (let di = 0; di < deltas.length; ++di) {
            const value = Math.max(
              bounds.min,
              Math.min(bounds.max, baseAngles[axis] + deltas[di]!),
            );
            if (value === baseAngles[axis]) continue;
            tryCandidate({ ...baseAngles, [axis]: value });
          }
        }
        if (bestPair) break;
      }
      if (!bestPair) {
        const axisPairs: readonly (readonly [typeof axes[number], typeof axes[number]])[] = [
          ["abduction", "elbow"],
          ["flexion", "elbow"],
          ["abduction", "flexion"],
        ];
        const pairTiers: readonly (readonly number[])[] = [
          [16, -16],
          [28, -28],
          [42, -42],
          [56, -56],
        ];
        for (let ti = 0; ti < pairTiers.length; ++ti) {
          const deltas = pairTiers[ti]!;
          for (let pi = 0; pi < axisPairs.length; ++pi) {
            const [axA, axB] = axisPairs[pi]!;
            const bA = limits[axA], bB = limits[axB];
            if (!bA || !bB) continue;
            for (let da = 0; da < deltas.length; ++da) {
              const vA = Math.max(
                bA.min,
                Math.min(bA.max, baseAngles[axA] + deltas[da]!),
              );
              if (vA === baseAngles[axA]) continue;
              for (let db = 0; db < deltas.length; ++db) {
                const vB = Math.max(
                  bB.min,
                  Math.min(bB.max, baseAngles[axB] + deltas[db]!),
                );
                if (vB === baseAngles[axB]) continue;
                tryCandidate({ ...baseAngles, [axA]: vA, [axB]: vB });
              }
            }
          }
          if (bestPair) break;
        }
      }
      if (!bestPair) {
        const wideTiers: readonly (readonly number[])[] = [
          [75, -75],
          [95, -95],
          [120, -120],
        ];
        for (let ti = 0; ti < wideTiers.length; ++ti) {
          const deltas = wideTiers[ti]!;
          for (let ai = 0; ai < axes.length; ++ai) {
            const axis = axes[ai]!;
            const bounds = limits[axis];
            if (!bounds) continue;
            for (let di = 0; di < deltas.length; ++di) {
              const value = Math.max(
                bounds.min,
                Math.min(bounds.max, baseAngles[axis] + deltas[di]!),
              );
              if (value === baseAngles[axis]) continue;
              tryCandidate({ ...baseAngles, [axis]: value });
            }
          }
          if (bestPair) break;
        }
      }
      // Fall back to coordinate descent across all axes when single-axis lifts
      // do not clear.
      if (!bestPair) {
        let angles = { ...baseAngles };
        search: for (let ai = 0; ai < axes.length; ++ai) {
          const axis = axes[ai]!;
          const bounds = limits[axis];
          if (!bounds) continue;
          const cur = angles[axis];
          const values = [
            Math.max(bounds.min, Math.min(bounds.max, cur + 12)),
            Math.max(bounds.min, Math.min(bounds.max, cur - 12)),
            Math.max(bounds.min, Math.min(bounds.max, cur + 24)),
            Math.max(bounds.min, Math.min(bounds.max, cur - 24)),
            (cur + bounds.max) / 2,
            (cur + bounds.min) / 2,
            bounds.max,
            bounds.min,
          ];
          for (let vi = 0; vi < values.length; ++vi) {
            const value = values[vi]!;
            if (value === angles[axis]) continue;
            const candidate = { ...angles, [axis]: value };
            const uJoint = {
              ...upper,
              abduction: candidate.abduction,
              flexion: candidate.flexion,
              twist: candidate.twist,
            };
            const lJoint = { ...lower, flexion: candidate.elbow };
            if (!withinArmRom(uJoint, lJoint)) continue;
            const lifted: IAutoMoviePose = {
              ...baseMid,
              joints: [...restJoints, uJoint, lJoint],
            };
            const midDepth = measureSelfDepth(
              compare,
              rig!.resolve!(lifted),
              frameScratch,
            );
            if (midDepth >= bestWorst) continue;
            const s1 = prepareArmPath(
              side,
              rig!,
              from,
              mid,
              a,
              lifted,
              undefined,
              false,
              false,
              false,
              digits,
            );
            const s2 = prepareArmPath(
              side,
              rig!,
              mid,
              to,
              lifted,
              b,
              undefined,
              false,
              false,
              false,
              digits,
            );
            bestLimit = bestWorst;
            const worst = Math.max(
              midDepth,
              probe(s1, s1Samples),
              probe(s2, s2Samples),
            );
            if (worst < bestWorst) {
              bestWorst = worst;
              bestPair = { s1, s2, lifted };
              angles = candidate;
            }
            if (worst <= CLEAR_LIMIT) break search;
          }
        }
      }
      if (!bestPair) {
        if (depth >= 2) return [direct];
        const s1 = prepareArmPath(
          side,
          rig!,
          from,
          mid,
          a,
          baseMid,
          undefined,
          false,
          false,
          false,
          digits,
        );
        const s2 = prepareArmPath(
          side,
          rig!,
          mid,
          to,
          baseMid,
          b,
          undefined,
          false,
          false,
          false,
          digits,
        );
        bestLimit = Infinity;
        return [
          ...(probe(s1, s1Samples) <= CLEAR_LIMIT ? [s1] : clearSegment(from, mid, a, baseMid, root, depth + 1)),
          ...(probe(s2, s2Samples) <= CLEAR_LIMIT ? [s2] : clearSegment(mid, to, baseMid, b, root, depth + 1)),
        ];
      }
      if (bestWorst <= CLEAR_LIMIT || depth >= 2)
        return [bestPair.s1, bestPair.s2];
      bestLimit = Infinity;
      return [
        ...(probe(bestPair.s1, s1Samples) <= CLEAR_LIMIT ? [bestPair.s1] : clearSegment(from, mid, a, bestPair.lifted, root, depth + 1)),
        ...(probe(bestPair.s2, s2Samples) <= CLEAR_LIMIT ? [bestPair.s2] : clearSegment(mid, to, bestPair.lifted, b, root, depth + 1)),
      ];
    }
    let from = trackStart, prior: IAutoMoviePose | undefined = opening;
    for (const { time, pose, root } of targets) {
      if (from < time)
        paths.push(...clearSegment(from, time, prior, pose, root));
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
    if (side === "left" && paths.length) {
      solvedLeft = samplePath;
      const leftContacts = notes.map((key) => ({
        from: start + (key.drive || key.travel > 0 ? key.touch : key.down),
        to: start + (key.drive || key.travel > 0 ? key.rest : key.lift),
      }));
      const leftDigits = new Set(digits);
      const leftCompare = compare;
      const leftUpperLimits = upperLimits;
      const leftLowerLimits = lowerLimits;
      const withinLeftRom = withinArmRom;
      clearLeftAt = (second, peerPose, root, priorKeys): boolean => {
        if (!leftCompare) return false;
        for (let c = 0; c < leftContacts.length; ++c) {
          const span = leftContacts[c]!;
          if (second >= span.from - 1e-6 && second <= span.to + 1e-6)
            return false;
        }
        let segIdx = -1;
        for (let i = 0; i < paths.length; ++i) {
          const seg = paths[i]!;
          if (seg.start + 1e-6 < second && second < seg.end - 1e-6) {
            segIdx =
            i;
            break;
          }
        }
        if (segIdx < 0) return false;
        const seg = paths[segIdx]!;
        // Keep the original left segment intact through any already-solved
        // right keys so lifting at `second` never retroactively disturbs them.
        let anchorTime = seg.start;
        for (let i = 0; i < priorKeys.length; ++i) {
          const pk = priorKeys[i]!;
          if (pk.time > anchorTime && pk.time < second - 0.02)
            anchorTime = pk.time;
        }
        const startBase = context.base(performer, { filmSecond: seg.start })?.motion?.pose ??
          opening;
        const anchorBase = anchorTime > seg.start
          ? (context.base(performer, { filmSecond: anchorTime })?.motion?.pose ?? opening)
          : startBase;
        const endBase = context.base(performer, { filmSecond: seg.end })?.motion?.pose ??
          opening;
        const aPose = seg(seg.start, startBase, root).pose;
        const anchorPose = anchorTime > seg.start ? seg(anchorTime, anchorBase, root).pose : aPose;
        const bPose = seg(seg.end, endBase, root).pose;
        const baseMid = seg(second, peerPose, root).pose;
        const upper = baseMid.joints.find((j) => j.bone === "leftUpperArm") ??
          { bone: "leftUpperArm" as const, flexion: 0, abduction: 0, twist: 0 };
        const lower = baseMid.joints.find((j) => j.bone === "leftLowerArm") ??
          { bone: "leftLowerArm" as const, flexion: 0, abduction: 0, twist: 0 };
        const restJoints = baseMid.joints.filter((j) => j.bone !== "leftUpperArm" && j.bone !== "leftLowerArm");
        const liftChoices = (
          value: number,
          bounds?: { min: number; max: number } | null,
        ): number[] => {
          if (!bounds) return [value];
          const out = [value];
          const deltas = [12, 24, 40, -12, -24, -40];
          for (let i = 0; i < deltas.length; ++i) {
            const v = Math.max(bounds.min, Math.min(bounds.max, value + deltas[i]!));
            if (!out.includes(v)) out.push(v);
          }
          const extremes = [(value + bounds.max) / 2, (value + bounds.min) / 2, bounds.max, bounds.min];
          for (let i = 0; i < extremes.length; ++i) {
            const v = extremes[i]!;
            if (!out.includes(v)) out.push(v);
          }
          return out;
        };
        let angles = {
          elbow: lower.flexion ?? 0,
          flexion: upper.flexion ?? 0,
          abduction: upper.abduction ?? 0,
          twist: upper.twist ?? 0,
        };
        const limits = {
          elbow: leftLowerLimits?.flexion,
          flexion: leftUpperLimits?.flexion,
          abduction: leftUpperLimits?.abduction,
          twist: leftUpperLimits?.twist,
        };
        let bestMid: IAutoMoviePose | undefined;
        let bestDepth = measureSelfDepth(leftCompare, resolve(baseMid), frameScratch);
        liftSearch: for (
          const axis of
          ["elbow", "flexion", "abduction", "twist"] as const
        ) {
          for (const value of liftChoices(angles[axis], limits[axis])) {
            const candidate = { ...angles, [axis]: value };
            const uJoint = { ...upper, abduction: candidate.abduction, flexion: candidate.flexion, twist: candidate.twist };
            const lJoint = { ...lower, flexion: candidate.elbow };
            if (!withinLeftRom(uJoint, lJoint)) continue;
            const lifted: IAutoMoviePose = {
              ...baseMid,
              joints: [...restJoints, uJoint, lJoint],
            };
            const d = measureSelfDepth(leftCompare, resolve(lifted), frameScratch);
            if (d < bestDepth) {
              bestDepth = d;
              bestMid = lifted;
              angles = candidate;
            }
            if (d <= CLEAR_LIMIT) break liftSearch;
          }
        }
        if (!bestMid || bestDepth > CLEAR_LIMIT) return false;
        if (anchorTime > seg.start) {
          const s0 = prepareArmPath("left", rig, seg.start, anchorTime, aPose, anchorPose, undefined, false, false, false, leftDigits);
          const s1 = prepareArmPath("left", rig, anchorTime, second, anchorPose, bestMid, undefined, false, false, false, leftDigits);
          const s2 = prepareArmPath("left", rig, second, seg.end, bestMid, bPose, undefined, false, false, false, leftDigits);
          paths.splice(segIdx, 1, s0, s1, s2);
        } else {
          const s1 = prepareArmPath("left", rig, seg.start, second, aPose, bestMid, undefined, false, false, false, leftDigits);
          const s2 = prepareArmPath("left", rig, second, seg.end, bestMid, bPose, undefined, false, false, false, leftDigits);
          paths.splice(segIdx, 1, s1, s2);
        }
        return true;
      };
    }
    arms.push({
      action,
      performer,
      limb,
      start: trackStart,
      end: trackEnd,
      bearing: digits.size > 0 || undefined,
      pickup: paths.length
        ? (second, pose, root) => samplePath(second, pose, root)
        : undefined,
      at(instant, owner) {
        if (!paths.length || !owner.bones)
          return { success: true, value: null };
        const base = owner.motion?.pose ?? { skeleton: rig.skeleton!.id, root: null, joints: [] };
        const sampled = samplePath(
          Math.min(trackEnd, Math.max(trackStart, instant.filmSecond)),
          base,
          owner.root,
        );
        return {
          success: true,
          value: {
            ...sampled.goal,
            fitted: { pose: sampled.pose, bones: sampled.bones },
          },
        };
      },
    });
  }
  return { success: true, value: { arms, contacts } };
}

/** Yaw `base` around `up` so `localSpan` aligns with `worldSpan` in the surface tangent plane. */
function alignChord(
  base: Rotation,
  up: Point,
  localSpan: Point,
  worldSpan: Point,
): Rotation | undefined {
  const nLen = V.length(up);
  if (nLen <= 1e-6) return undefined;
  const n = V.scale(up, 1 / nLen);
  const cur = Q.rotateVector(base, localSpan);
  const cProj = V.addScaled(cur, n, -V.dot(cur, n));
  const wProj = V.addScaled(worldSpan, n, -V.dot(worldSpan, n));
  const cLen = V.length(cProj);
  const wLen = V.length(wProj);
  if (cLen <= 1e-6 || wLen <= 1e-6) return undefined;
  const cHat = V.scale(cProj, 1 / cLen);
  const wHat = V.scale(wProj, 1 / wLen);
  const angleDeg = Math.atan2(V.dot(n, V.cross(cHat, wHat)), V.dot(cHat, wHat)) *
    (180 /
    Math.PI);
  return Q.multiply(Q.prepareAxisAngle(n)(angleDeg), base);
}

/** Build a surface-aligned basis with +Y along `up` and +Z projected along `heading`. */
function surfaceBasis(up: Point, heading: Point, fallback: Rotation): Rotation {
  const nLen = V.length(up);
  if (nLen <= 1e-6) return fallback;
  const n = V.scale(up, 1 / nLen);
  const proj = V.addScaled(heading, n, -V.dot(heading, n));
  const pLen = V.length(proj);
  if (pLen <= 1e-6) return fallback;
  const fwd = V.scale(proj, 1 / pLen);
  const along = V.cross(n, fwd);
  if (V.length(along) <= 1e-6) return fallback;
  return Transform.facing({ x: 0, y: 0, z: 0 }, n, along).rotation;
}

/** Rotate the hand so its measured wrist-to-tip vector aligns along `direction` with dorsum near `up`. */
function alignOffset(
  offset: Point,
  direction: Point,
  up: Point,
  fallback: Rotation,
): Rotation {
  const oLen = V.length(offset);
  const dLen = V.length(direction);
  if (oLen <= 1e-6 || dLen <= 1e-6) return fallback;
  const uLocal = V.scale(offset, 1 / oLen);
  const uWorld = V.scale(direction, 1 / dLen);
  const localRef: Point = Math.abs(uLocal.y) < 0.99
    ? { x: 0, y: 1, z: 0 }
    : { x: 0, y: 0, z: 1 };
  const localProj = V.addScaled(localRef, uLocal, -V.dot(localRef, uLocal));
  const localProjLen = V.length(localProj);
  if (localProjLen <= 1e-6) return fallback;
  const vLocal = V.scale(localProj, 1 / localProjLen);
  const worldRef: Point = V.length(V.cross(up, uWorld)) > 1e-6
    ? up
    : Math.abs(uWorld.y) < 0.99
      ? { x: 0, y: 1, z: 0 }
      : { x: 0, y: 0, z: 1 };
  const worldProj = V.addScaled(worldRef, uWorld, -V.dot(worldRef, uWorld));
  const worldProjLen = V.length(worldProj);
  if (worldProjLen <= 1e-6) return fallback;
  const vWorld = V.scale(worldProj, 1 / worldProjLen);
  const rLocal = surfaceBasis(vLocal, uLocal, fallback);
  const rWorld = surfaceBasis(vWorld, uWorld, fallback);
  return Q.multiply(rWorld, Q.inverse(rLocal));
}

/** Measure the worst arm-to-body self-penetration for a posed arm. */
function measureSelfDepth(
  compare: ReturnType<typeof preparePairs> | undefined,
  bones: NonNullable<Reader.ISubject["bones"]>,
  frames: Map<string, Frame>,
): number {
  if (!compare) return 0;
  frames.clear();
  for (let i = 0; i < bones.length; ++i) {
    const bone = bones[i];
    if (bone) frames.set(bone.bone, Rigid.bone(bone));
  }
  return compare(frames)?.depth ?? Infinity;
}
