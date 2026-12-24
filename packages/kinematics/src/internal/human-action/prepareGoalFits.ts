import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig, Rigs } from "../performance/retainedRigs";
import type { ApplyGoals } from "./ApplyGoals";
import type { IPreparedLimbKey } from "./IPreparedLimbKey";
import type { IPreparedLimbSpan } from "./IPreparedLimbSpan";
import { prepareFreeReach } from "./prepareFreeReach";
import { prepareLimbFit } from "./prepareLimbFit";

export function prepareGoalFits(
  goals: readonly IGoalTrack[],
  rigs: Rigs,
  terminal: number,
  bind: typeof prepareLimbFit = prepareLimbFit,
): IAutoMovieResult<ReadonlyMap<string, ApplyGoals>, IAutoMovieCompilerFinding, null> {
  const groups = new Map<string, IGoalTrack[]>();
  for (const goal of goals) {
    const list = groups.get(goal.performer) ?? [];
    list.push(goal);
    groups.set(goal.performer, list);
  }
  const result = new Map<string, ApplyGoals>();
  for (const [id, tracks] of groups) {
    const rig = rigs.get(id);
    const skeleton = rig?.skeleton;
    if (!rig || !skeleton) return motionFailure("motion.fit", "reference", id,
      "a skeletal performer", "A moving goal requires an articulated rig.");
    const fits = new Map<AutoMovieHumanLimb, NonNullable<ReturnType<typeof prepareLimbFit>>>();
    const indices = new Map<AutoMovieHumanLimb, number[]>();
    tracks.sort((a, b) => a.start - b.start || a.end - b.end);
    for (const [index, track] of tracks.entries()) {
      const { limb, start, end } = track;
      if (start <= end) {
        // Ordered goal interval.
      } else return motionFailure("motion.fit", "timing", limb, "an ordered goal interval",
        "The moving goal has invalid boundaries.", [id, track.action, limb]);
      const list = indices.get(limb);
      const before = list && tracks[list[list.length - 1]!];
      if (
        before &&
        (before.end > start ||
        before.start === start && start === end)
      )
        return motionFailure("motion.fit", "conflict", limb, "one active target per limb",
          "Two moving goals occupy the same limb.", [id, track.action, limb]);
      if (list) {
        list.push(index);
        continue;
      }
      indices.set(limb, [index]);
      const fit = bind(rig, limb);
      if (!fit) return motionFailure("motion.fit", "reference", limb,
        "a complete articulated chain", "The goal has no upper, lower and terminal chain.");
      fits.set(limb, fit);
    }
    const previous = new Map<AutoMovieHumanLimb, IGoalTrack>();
    const paths = tracks.some((track) => track.freeArm || track.resolveFollow)
      ? new Array<ReturnType<typeof prepareFreeReach> | undefined>(
          tracks.length,
        )
      : undefined;
    if (paths) {
      for (const follow of [false, true]) for (
        const [index, track] of
        tracks.entries()
      ) {
        if (Boolean(track.follows) !== follow) continue;
        const prior = track.freeArm?.guard && previous.get(track.limb);
        previous.set(track.limb, track);
        const guard = prior && prior.end === track.start && prior.freeArm?.release === prior.end
          ? prior
          : undefined;
        if (!track.freeArm && !track.resolveFollow) continue;
        let boundTrack = track;
        if (track.follows) {
          const leadLimb = track.follows;
          const leadList = indices.get(leadLimb);
          const leadFit = fits.get(leadLimb);
          const rawBase = track.freeArm?.base ?? track.base;
          if (leadList && leadFit && rawBase) {
            const leadAt = (
              instant: Parameters<NonNullable<IGoalTrack["freeArm"]>["base"]>[0],
            ) => {
              const owner = rawBase(instant);
              if (!owner?.bones) return owner;
              const { filmSecond } = instant;
              const left = instant.side === "left" ||
                (instant.side === undefined &&
                filmSecond === terminal);
              let subject = owner;
              for (const idx of leadList) {
                const lead = tracks[idx]!;
                if (lead.start > filmSecond) break;
                if (
                  lead.start === lead.end ||
                  (left ? lead.start < filmSecond : filmSecond < lead.end)
                ) {
                  const pose = subject.motion?.pose ??
                    { skeleton: skeleton.id, root: null, joints: [] };
                  const leadPath = lead.pickup ?? paths[idx]?.(filmSecond);
                  const free = leadPath && (filmSecond < lead.end || !lead.pickup || lead.keepPickupEnd)
                    ? leadPath(filmSecond, pose, subject.root)
                    : undefined;
                  const target: ReturnType<IGoalTrack["at"]> = free
                    ? { success: true as const, value: free.goal }
                    : lead.at(instant, subject);
                  if (!target.success || !target.value || !subject.bones) break;
                  const solved = free ?? target.value.fitted;
                  const fitted = leadFit(
                    subject.root,
                    solved?.pose ?? pose,
                    solved?.bones ?? subject.bones,
                    target.value,
                    lead.action,
                  );
                  if (fitted.success && fitted.value)
                    subject = { ...subject, bones: fitted.value.bones,
                      motion: { pose: fitted.value.pose, expression: subject.motion?.expression ?? null } };
                  break;
                }
              }
              return subject;
            };
            track.resolveFollow?.(leadAt);
            if (track.freeArm)
              boundTrack =
                { ...track, freeArm: { ...track.freeArm, base: leadAt } };
          }
        }
        if (boundTrack.freeArm)
          paths[index] =
            prepareFreeReach(boundTrack, rig, fits.get(track.limb)!, guard);
      }
    }
    const preparedSpans = tracks.some((track) => track.base !== undefined)
      ? new Array<IPreparedLimbSpan | undefined>(tracks.length)
      : undefined;
    if (preparedSpans) {
      for (const [index, track] of tracks.entries()) {
        if (!track.base) continue;
        const prepared = prepareTrackSpan(
          track,
          rig,
          fits.get(track.limb)!,
          paths?.[index],
          terminal,
        );
        if (!prepared) continue;
        if (!prepared.success) return prepared;
        preparedSpans[index] = prepared.value;
      }
    }
    const checkFits = tracks.some(
      (track, index) => track.checkFit && !preparedSpans?.[index],
    );
    const apply: ApplyGoals = (instant, owner) => {
      const { filmSecond } = instant;
      const left = instant.side === "left" ||
        (instant.side === undefined &&
        filmSecond === terminal);
      let subject = owner;
      const errors: IAutoMovieCompilerFinding[] = [];
      // An admitted limb has monotone ends. Search by end so an instant
      // between adjacent windows remains visible on both sides. Keep the
      // original cross-limb order for sequential fits and their findings.
      const active: number[] = [];
      for (const list of indices.values()) {
        let low = 0, high = list.length;
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          if (tracks[list[mid]!]!.end < filmSecond) low = mid + 1;
          else high = mid;
        }
        for (let i = low; i < list.length; ++i) {
          const index = list[i]!;
          const { start, end } = tracks[index]!;
          if (start > filmSecond) break;
          if (start === end || (left ? start < filmSecond : filmSecond < end))
            active.push(index);
        }
      }
      if (indices.size > 1 && active.length > 1) active.sort((a, b) =>
        Number(!!tracks[a]!.follows) - Number(!!tracks[b]!.follows) || a - b);
      for (const index of active) {
        const track = tracks[index]!;
        const { limb, action } = track;
        const pose = subject.motion?.pose ??
          { skeleton: skeleton.id, root: null, joints: [] };
        const conflict = subject.limbs.some((row) => row.limb === limb);
        const prepared = preparedSpans?.[index];
        if (prepared) {
          if (!subject.bones || conflict) {
            errors.push(...motionFailure("motion.fit", "conflict", limb, "one available limb",
              "A moving goal conflicts with the base pose.", [id, action, limb]).errors);
            continue;
          }
          // G6 Read Contract (R): O(log K) span lookup + joint interpolation + single FK resolve,
          // zero prepareLimbFit and zero checkFit calls during playback reads.
          const sampled = readPreparedSpan(prepared, filmSecond, pose, rig);
          subject = {
            ...subject,
            bones: sampled.bones,
            limbs: [...subject.limbs, sampled.observation],
            motion: { pose: sampled.pose, expression: subject.motion?.expression ?? null },
          };
          continue;
        }
        const path = track.pickup ?? paths?.[index]?.(filmSecond);
        // A free return or carry closure owns its left limit. An approach pickup
        // instead hands its end to the incoming grip, which may carry new limits.
        const free = path && (filmSecond < track.end || !track.pickup || track.keepPickupEnd) && subject.bones && !conflict
          ? path(filmSecond, pose, subject.root)
          : undefined;
        const target: ReturnType<IGoalTrack["at"]> = free
          ? { success: true as const, value: free.goal }
          : track.at(instant, track.follows || track.bearing ? subject : owner);
        if (!target.success) {
          errors.push(...target.errors);
          continue;
        }
        if (!target.value) continue;
        if (!subject.bones || conflict) {
          errors.push(...motionFailure("motion.fit", "conflict", limb, "one available limb",
            "A moving goal conflicts with the base pose.", [id, action, limb]).errors);
          continue;
        }
        const solved = free ?? (target.value.fitted && subject !== owner ? (() => {
          const merged = new Map(pose.joints.map((j) => [j.bone, j]));
          const orig = new Map((owner.motion?.pose.joints ?? []).map((j) => [j.bone, j]));
          for (const j of target.value.fitted.pose.joints) {
            const prev = orig.get(j.bone);
            if (
              !prev || prev.flexion !== j.flexion || prev.abduction !== j.abduction || prev.twist !== j.twist
            )
              merged.set(j.bone, j);
          }
          const nextPose = { ...pose, joints: [...merged.values()] };
          return { pose: nextPose, bones: rig.resolve!(nextPose) };
        })() : target.value.fitted);
        const fitted = fits.get(limb)!(
          subject.root,
          solved?.pose ?? pose,
          solved?.bones ?? subject.bones,
          target.value,
          action,
          left && track.regularAt === filmSecond,
        );
        if (!fitted.success) errors.push(...fitted.errors);
        if (!fitted.value) continue;
        subject = { ...subject, bones: fitted.value.bones,
          limbs: [...subject.limbs, fitted.value.observation],
          motion: { pose: fitted.value.pose, expression: subject.motion?.expression ?? null } };
      }
      if (checkFits) for (const index of active) {
        if (preparedSpans?.[index]) continue;
        const findings = tracks[index]!.checkFit?.(instant, subject);
        if (findings) errors.push(...findings);
      }
      return errors.length
        ? {
            success: false,
            value: subject,
            errors: errors.map((error) => ({
              ...error,
              location: { subject: id, filmTime: filmSecond },
            })),
          }
        : { success: true, value: subject };
    };
    const spans = paths?.every((path, i) => path?.spans && !tracks[i]!.pickup)
      ? paths.flatMap((path) => path!.spans!)
      : undefined;
    result.set(
      id,
      spans
        ? Object.assign(apply, {
            spans,
            windows: tracks.map(({ start, end }) => ({ start, end })),
          })
        : apply,
    );
  }
  return { success: true, value: result };
}

function limbBones(limb: AutoMovieHumanLimb): readonly Bone[] {
  const side = limb.startsWith("left") ? "left" : "right";
  return limb.endsWith("Arm")
    ? [`${side}Shoulder`, `${side}UpperArm`, `${side}LowerArm`, `${side}Hand`]
    : [`${side}UpperLeg`, `${side}LowerLeg`, `${side}Foot`];
}

function extractChangedJoints(
  before: IAutoMoviePose,
  after: IAutoMoviePose,
  activeSet: ReadonlySet<Bone>,
): IAutoMovieJointPose[] {
  const orig = new Map(before.joints.map((j) => [j.bone, j]));
  const out: IAutoMovieJointPose[] = [];
  for (const j of after.joints) {
    if (activeSet.has(j.bone)) {
      out.push(j);
      continue;
    }
    const prev = orig.get(j.bone);
    if (
      !prev ||
      prev.flexion !== j.flexion ||
      prev.abduction !== j.abduction ||
      prev.twist !== j.twist
    ) {
      out.push(j);
    }
  }
  return out;
}

function interpolateJoints(
  a: readonly IAutoMovieJointPose[],
  b: readonly IAutoMovieJointPose[],
  u: number,
): IAutoMovieJointPose[] {
  if (u <= 0) return [...a];
  if (u >= 1) return [...b];
  const mapA = new Map(a.map((j) => [j.bone, j]));
  const mapB = new Map(b.map((j) => [j.bone, j]));
  const bones = new Set<Bone>([...mapA.keys(), ...mapB.keys()]);
  const out: IAutoMovieJointPose[] = [];
  for (const bone of bones) {
    const ja = mapA.get(bone);
    const jb = mapB.get(bone);
    const af = ja?.flexion ?? 0, aa = ja?.abduction ?? 0, at = ja?.twist ?? 0;
    const bf = jb?.flexion ?? 0, ba = jb?.abduction ?? 0, bt = jb?.twist ?? 0;
    out.push({
      bone,
      flexion: af + (bf - af) * u,
      abduction: aa + (ba - aa) * u,
      twist: at + (bt - at) * u,
    });
  }
  return out;
}

function mergeJoints(
  basePose: IAutoMoviePose,
  solved: readonly IAutoMovieJointPose[],
): IAutoMoviePose {
  const merged = new Map(basePose.joints.map((j) => [j.bone, j]));
  for (const j of solved) merged.set(j.bone, j);
  return { ...basePose, joints: [...merged.values()] };
}

function prepareTrackSpan(
  track: IGoalTrack,
  rig: IRig,
  fit: NonNullable<ReturnType<typeof prepareLimbFit>>,
  freeReach: ReturnType<typeof prepareFreeReach> | undefined,
  terminal: number,
): IAutoMovieResult<IPreparedLimbSpan, IAutoMovieCompilerFinding, null> | undefined {
  const baseReader = track.base;
  if (
    !baseReader ||
    !rig.human ||
    !rig.skeleton ||
    !rig.resolve ||
    track.follows ||
    track.bearing
  ) {
    return undefined;
  }
  const skeletonId = rig.skeleton.id;
  const activeSet = new Set<Bone>(limbBones(track.limb));
  const upperBone: Bone = track.limb === "leftArm"
    ? "leftUpperArm"
    : track.limb === "rightArm"
      ? "rightUpperArm"
      : track.limb === "leftLeg"
        ? "leftUpperLeg"
        : "rightUpperLeg";
  const lowerBone: Bone = track.limb === "leftArm"
    ? "leftLowerArm"
    : track.limb === "rightArm"
      ? "rightLowerArm"
      : track.limb === "leftLeg"
        ? "leftLowerLeg"
        : "rightLowerLeg";
  const endBone: Bone = track.limb === "leftArm"
    ? "leftHand"
    : track.limb === "rightArm"
      ? "rightHand"
      : track.limb === "leftLeg"
        ? "leftFoot"
        : "rightFoot";
  const chainIndices: readonly number[] = [
    Index[upperBone],
    Index[lowerBone],
    Index[endBone],
  ];
  const endIndex = Index[endBone];

  const worldChainFrames = (
    root: Frame,
    bones: ReturnType<NonNullable<IRig["resolve"]>>,
  ): Frame[] => {
    const toWorld = Rigid.prepareCompose(root);
    return chainIndices.map((idx) => {
      const b = bones[idx];
      return b ? toWorld(Rigid.bone(b)) : root;
    });
  };

  interface IPreparedKeySample {
    readonly key: IPreparedLimbKey;
    readonly root: Frame;
    readonly basePose: IAutoMoviePose;
    readonly exactFrames: readonly Frame[];
  }

  const times = new Set<number>([track.start, track.end]);
  if (track.freeArm) {
    times.add(track.freeArm.arrival);
    times.add(track.freeArm.release);
    for (const s of track.freeArm.stages ?? []) {
      times.add(s.start);
      times.add(s.end);
    }
  }
  for (const t of track.decisive ?? []) {
    if (t >= track.start && t <= track.end) times.add(t);
  }
  const sortedTimes = [...times].filter((t) => t >= track.start && t <= track.end).sort(
    (a, b) => a - b,
  );

  const solveKey = (
    instant: Reader.IInstant,
  ): IAutoMovieResult<IPreparedKeySample | null, IAutoMovieCompilerFinding, null> => {
    const owner = baseReader(instant);
    if (!owner?.bones) return { success: true, value: null };
    const pose = owner.motion?.pose ??
      { skeleton: skeletonId, root: null, joints: [] };
    const path = track.pickup ?? freeReach?.(instant.filmSecond);
    const free = path && (instant.filmSecond < track.end || !track.pickup || track.keepPickupEnd)
      ? path(instant.filmSecond, pose, owner.root)
      : undefined;
    const target: ReturnType<IGoalTrack["at"]> = free
      ? { success: true as const, value: free.goal }
      : track.at(instant, owner);
    if (!target.success) return target;
    if (!target.value) return { success: true, value: null };
    const solved = free ?? target.value.fitted;
    const left = instant.side === "left" ||
      (instant.side === undefined &&
      instant.filmSecond === terminal);
    const fitted = fit(
      owner.root,
      solved?.pose ?? pose,
      solved?.bones ?? owner.bones,
      target.value,
      track.action,
      left && track.regularAt === instant.filmSecond,
    );
    if (!fitted.success)
      return { success: false, value: null, errors: fitted.errors };
    const nextSubject: Reader.ISubject = {
      ...owner,
      bones: fitted.value.bones,
      limbs: [...owner.limbs, fitted.value.observation],
      motion: {
        pose: fitted.value.pose,
        expression: owner.motion?.expression ?? null,
      },
    };
    const checkErrors = track.checkFit?.(instant, nextSubject);
    if (checkErrors?.length) {
      return { success: false, value: null, errors: [...checkErrors] };
    }
    return {
      success: true,
      value: {
        key: {
          filmSecond: instant.filmSecond,
          ...(instant.side ? { side: instant.side } : {}),
          joints: extractChangedJoints(pose, fitted.value.pose, activeSet),
          observation: fitted.value.observation,
        },
        root: owner.root,
        basePose: pose,
        exactFrames: worldChainFrames(owner.root, fitted.value.bones),
      },
    };
  };

  const keys: IPreparedKeySample[] = [];
  for (let i = 0; i < sortedTimes.length; ++i) {
    const t = sortedTimes[i]!;
    const side: "left" | "right" | undefined = i === sortedTimes.length - 1 && track.end > track.start
      ? "left"
      : undefined;
    const res = solveKey({ filmSecond: t, ...(side ? { side } : {}) });
    if (!res.success) return res;
    if (!res.value) return undefined;
    keys.push(res.value);
  }
  if (!keys.length) return undefined;

  // Measure per-bone object-space shell radii from the first solved chain
  // (`nfrechette/acl@8cd67970a1`, MIT, `transform_metrics.h:40-212`).
  const firstFrames = keys[0]!.exactFrames;
  const upperRadius = Math.max(
    V.distance(firstFrames[0]!.position, firstFrames[1]!.position),
    0.1,
  );
  const lowerRadius = Math.max(
    V.distance(firstFrames[1]!.position, firstFrames[2]!.position),
    0.1,
  );
  const endRadius = 0.08;
  const shellRadii: readonly number[] = [upperRadius, lowerRadius, endRadius];

  // Adaptive midpoint refinement (M4/M6) where interpolated joint curves miss
  // the goal tolerance or object-space shell-point error bound on moving targets.
  const refined: IPreparedKeySample[] = [keys[0]!];
  const refineSpan = (
    a: IPreparedKeySample,
    b: IPreparedKeySample,
    depth: number,
  ): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> => {
    if (
      depth >= 5 ||
      b.key.filmSecond - a.key.filmSecond <= Film.FILM_REFINEMENT
    ) {
      refined.push(b);
      return { success: true, value: null };
    }
    const mid = (a.key.filmSecond + b.key.filmSecond) / 2;
    const midInstant: Reader.IInstant = { filmSecond: mid };
    const owner = baseReader(midInstant);
    if (!owner?.bones) {
      refined.push(b);
      return { success: true, value: null };
    }
    const basePose = owner.motion?.pose ??
      { skeleton: skeletonId, root: null, joints: [] };
    const path = track.pickup ?? freeReach?.(mid);
    const free = path && (mid < track.end || !track.pickup || track.keepPickupEnd)
      ? path(mid, basePose, owner.root)
      : undefined;
    const target = free
      ? { success: true as const, value: free.goal }
      : track.at(midInstant, owner);
    if (!target.success) return target;
    if (!target.value) {
      refined.push(b);
      return { success: true, value: null };
    }
    const interpJoints = interpolateJoints(a.key.joints, b.key.joints, 0.5);
    const interpPose = mergeJoints(basePose, interpJoints);
    const interpBones = rig.resolve!(interpPose);
    const tip = interpBones[endIndex];
    let misses = !tip;
    if (tip) {
      const actual = Rigid.prepareCompose(owner.root)({
        position: tip.worldPosition,
        rotation: tip.worldRotation,
      });
      if (
        V.distance(actual.position, target.value.point) >
        Film.FILM_REFINEMENT
      )
        misses = true;
      if (
        target.value.rotation &&
        Q.angle(actual.rotation, target.value.rotation) > Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD
      ) {
        misses = true;
      }
    }
    if (!misses) {
      refined.push(b);
      return { success: true, value: null };
    }
    const solvedMid = solveKey(midInstant);
    if (!solvedMid.success) return solvedMid;
    if (!solvedMid.value) {
      refined.push(b);
      return { success: true, value: null };
    }
    const interpFrames = worldChainFrames(owner.root, interpBones);
    const shellErr = K.measureShellPointError(
      solvedMid.value.exactFrames,
      interpFrames,
      shellRadii,
    );
    if (shellErr <= Film.FILM_REFINEMENT) {
      refined.push(b);
      return { success: true, value: null };
    }
    const leftHalf = refineSpan(a, solvedMid.value, depth + 1);
    if (!leftHalf.success) return leftHalf;
    return refineSpan(solvedMid.value, b, depth + 1);
  };

  for (let i = 0; i + 1 < keys.length; ++i) {
    const step = refineSpan(keys[i]!, keys[i + 1]!, 0);
    if (!step.success) return step;
  }

  // Certified O(N log N) object-space shell-point keyframe stripping
  // (`nfrechette/acl@8cd67970a1`, MIT, `keyframe_stripping.h:40-130`), preserving
  // every decisive event boundary while guaranteeing worst-case chain displacement
  // <= FILM_REFINEMENT across all interior samples.
  let finalKeys: readonly IPreparedLimbKey[] = refined.map(
    (sample) => sample.key,
  );
  if (refined.length > 2) {
    const decisiveSet = new Set(sortedTimes);
    const pinnedIndices: number[] = [];
    for (let i = 0; i < refined.length; ++i) {
      if (decisiveSet.has(refined[i]!.key.filmSecond)) pinnedIndices.push(i);
    }
    const stripped = K.stripKeyframesByShellError(
      refined.map((sample) => sample.key.filmSecond),
      refined.map((sample) => sample.exactFrames),
      shellRadii,
      Film.FILM_REFINEMENT,
      (leftIndex, rightIndex, sampleTime, sampleIndex) => {
        const leftSample = refined[leftIndex]!;
        const rightSample = refined[rightIndex]!;
        const targetSample = refined[sampleIndex]!;
        const span = rightSample.key.filmSecond - leftSample.key.filmSecond;
        const u = span > 0 ? (sampleTime - leftSample.key.filmSecond) / span : 0;
        const interpPose = mergeJoints(
          targetSample.basePose,
          interpolateJoints(leftSample.key.joints, rightSample.key.joints, u),
        );
        return worldChainFrames(targetSample.root, rig.resolve!(interpPose));
      },
      { pinnedIndices },
    );
    finalKeys = stripped.keptIndices.map((idx) => refined[idx]!.key);
  }

  return {
    success: true,
    value: {
      start: track.start,
      end: track.end,
      keys: finalKeys,
      certification: { type: "proof", representation: "display" },
    },
  };
}

function readPreparedSpan(
  span: IPreparedLimbSpan,
  filmSecond: number,
  pose: IAutoMoviePose,
  rig: IRig,
): { readonly pose: IAutoMoviePose; readonly bones: ReturnType<NonNullable<IRig["resolve"]>>; readonly observation: Reader.ILimb } {
  const { keys } = span;
  if (keys.length === 1 || filmSecond <= keys[0]!.filmSecond) {
    const k = keys[0]!;
    const nextPose = mergeJoints(pose, k.joints);
    return {
      pose: nextPose,
      bones: rig.resolve!(nextPose),
      observation: k.observation,
    };
  }
  const last = keys[keys.length - 1]!;
  if (filmSecond >= last.filmSecond) {
    const nextPose = mergeJoints(pose, last.joints);
    return {
      pose: nextPose,
      bones: rig.resolve!(nextPose),
      observation: last.observation,
    };
  }
  let lo = 0;
  let hi = keys.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (keys[mid]!.filmSecond <= filmSecond) lo = mid;
    else hi = mid;
  }
  const a = keys[lo]!;
  const b = keys[hi]!;
  const spanLen = b.filmSecond - a.filmSecond;
  const u = spanLen > 0 ? (filmSecond - a.filmSecond) / spanLen : 0;
  const joints = interpolateJoints(a.joints, b.joints, u);
  const nextPose = mergeJoints(pose, joints);
  return {
    pose: nextPose,
    bones: rig.resolve!(nextPose),
    observation: u < 0.5 ? a.observation : b.observation,
  };
}
