import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanoidRestFrame,
  AutoMovieHumanDefaultHumanoidRom as DefaultRom,
} from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePose,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { digitChains } from "../human-hand/digitChains";
import type { IRig } from "../performance/retainedRigs";
import { prepareArmPath } from "./prepareArmPath";
import type { prepareLimbFit } from "./prepareLimbFit";

/** A straight resting arm has no unique elbow plane. Leave it in joint space. */
export function prepareFreeReach(
  track: IGoalTrack,
  rig: IRig,
  fit: NonNullable<ReturnType<typeof prepareLimbFit>>,
  guard?: IGoalTrack,
) {
  const { freeArm, start, end, limb, action } = track;
  const { skeleton, resolve } = rig;
  if (
    !freeArm ||
    !rig.human ||
    !skeleton ||
    !resolve ||
    (limb !== "leftArm" &&
    limb !== "rightArm")
  )
    return;
  const { arrival, release, base, clasp } = freeArm;
  const skeletonId = skeleton.id;
  const geometry = clasp && (rig.geometry ?? rig.segments ?? rig.profile);
  const self = geometry ? preparePairs(geometry, null) : undefined;
  const slots = geometry ? geometry.segments.filter((item) => item.shapes.length)
    .map(({ bone }) => ({ bone, index: Index[bone as AutoMovieHumanoidBone] })) : [];
  function boundary(instant: Reader.IInstant, source = track, check = false) {
    const actor = (source.freeArm?.base ?? base)(instant);
    if (!actor?.bones) return;
    const target = source.at(instant, actor);
    if (!target.success || !target.value) return;
    const pose = actor.motion?.pose ??
      { skeleton: skeletonId, root: null, joints: [] };
    const solved = target.value.fitted;
    const result = fit(
      actor.root,
      solved?.pose ?? pose,
      solved?.bones ?? actor.bones,
      target.value,
      action,
    );
    if (!result.success) return;
    if (check && self) {
      const frames = new Map<string, Frame>();
      for (const { bone, index } of slots) {
        const item = result.value.bones[index];
        if (item) frames.set(bone, Rigid.bone(item));
      }
      const depth: number = self(frames, frames)?.depth ?? 0;
      if (depth <= Film.FILM_SELF - Film.FILM_REFINEMENT) {
        // Clear of self-contact.
      } else return;
    }
    return result.value.pose;
  }
  const entry = base({ filmSecond: start });
  const exit = release === end
    ? entry
    : base({ filmSecond: end, side: "left" });
  if (!entry || !exit) return;
  // A grazing spatial handoff can still sweep the elbow through the torso
  // on its way there. Find the earliest clearance-verified handoff on the
  // second half of the approach/withdrawal, checking both the handoff point
  // and its midpoint toward contact so the spatial segment stays clear.
  const side = limb === "leftArm" ? "left" : "right";
  function transition(rest: number, contact: number) {
    const seek = (filmSecond: number): Reader.IInstant => rest > contact
      ? { filmSecond, side: "left" }
      : { filmSecond };
    const span = Math.abs(contact - rest);
    const clearAt = (time: number) => {
      const pose = boundary(seek(time), track, true);
      if (!pose) return undefined;
      if (self && Math.abs(contact - time) > Film.FILM_REFINEMENT) {
        const midPose = boundary(seek((time + contact) / 2), track, true);
        if (!midPose) return undefined;
      }
      return pose;
    };
    const mid = rest + (contact - rest) / 2;
    const midPose = clearAt(mid);
    if (midPose) return { time: mid, pose: midPose };
    // Bisect from midpoint toward contact to locate the earliest clear spatial handoff.
    const joined = boundary(seek(contact));
    if (!joined) return undefined;
    if (span <= Film.FILM_REFINEMENT) return { time: contact, pose: joined };
    let blocked = mid;
    let clear = contact;
    let bestPose = joined;
    for (
      let iter = 0;
      iter < 8 && Math.abs(clear - blocked) > Film.FILM_REFINEMENT;
      ++iter
    ) {
      const trial = (blocked + clear) / 2;
      const pose = clearAt(trial);
      if (pose) {
        clear = trial;
        bestPose = pose;
      } else blocked = trial;
    }
    return { time: clear, pose: bestPose };
  }
  let meet = arrival;
  let leave = release;
  let first: ReturnType<typeof boundary>;
  let lastPose: ReturnType<typeof boundary>;
  if (clasp) {
    const approach = transition(start, arrival);
    if (!approach || approach.time <= start) return;
    const withdrawal = transition(end, release);
    if (!withdrawal || withdrawal.time >= end) return;
    meet = approach.time;
    first = approach.pose;
    leave = withdrawal.time;
    lastPose = withdrawal.pose;
  } else {
    if (meet <= start) return;
    first = boundary({ filmSecond: meet });
    if (!first) return;
  }
  const unwind = track.held !== undefined;
  const held = guard && boundary({ filmSecond: start, side: "left" }, guard);
  const resolvePose = resolve;
  const activeFree = freeArm;
  const armBones = [
    `${side}UpperArm`,
    `${side}LowerArm`,
    `${side}Hand`,
  ] as const;
  const handIndex = Index[armBones[2]];
  const elbowIndex = Index[armBones[1]];
  const availableBones = new Set<string>(
    skeleton.bones.map((item) => item.bone),
  );
  const trackedIndices: number[] = [
    ...armBones,
    ...Object.values(digitChains(side)).flat(),
  ].filter((bone) => availableBones.has(bone)).map((bone) => Index[bone]);
  const armScans = armBones.map((bone) => {
    const constraint = skeleton.bones.find((item) => item.bone === bone)?.constraint ?? DefaultRom[bone];
    return {
      bone,
      scan: constraint ? Rom.prepareScanJointRom(bone, constraint) : null,
    };
  });
  function opposed(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    const dot = V.dot(a, b);
    return dot < 0 ? -dot / Math.max(V.length(a), V.length(b)) : 0;
  }
  function makeSpan(
    spanStart: number,
    spanEnd: number,
    openingPose: IAutoMoviePose | undefined,
    closurePose: IAutoMoviePose | undefined,
  ) {
    const plain = prepareArmPath(
      side,
      rig,
      spanStart,
      spanEnd,
      openingPose,
      closurePose,
      undefined,
      unwind,
      activeFree.collar,
      activeFree.thumb,
      activeFree.digits,
    );
    if (unwind || spanEnd <= spanStart) return plain;
    const sampleTimes: number[] = [spanStart];
    const firstTick = Math.floor(spanStart * 24) + 1;
    const lastTick = Math.ceil(spanEnd * 24) - 1;
    for (let k = firstTick; k <= lastTick; ++k) {
      const t = k / 24;
      if (t > spanStart + 1e-9 && t < spanEnd - 1e-9) sampleTimes.push(t);
    }
    sampleTimes.push(spanEnd);
    if (sampleTimes.length < 3) return plain;
    const actors = sampleTimes.map((t, i) =>
      base(
        i === sampleTimes.length - 1
          ? { filmSecond: t, side: "left" }
          : { filmSecond: t },
      ),
    );
    if (actors.some((actor) => !actor)) return plain;
    const peakReversal = (candidate: typeof plain): number => {
      const points: IAutoMovieVector3[][] = sampleTimes.map((t, i) => {
        const actor = actors[i]!;
        const basePose = actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
        const sample = candidate(t, basePose, actor.root);
        const world = Rigid.preparePoint(actor.root);
        return trackedIndices.map((idx) =>
          world(sample.bones[idx]!.worldPosition),
        );
      });
      let worst = 0;
      for (let i = 1; i + 1 < points.length; ++i) {
        const prev = points[i - 1]!;
        const curr = points[i]!;
        const next = points[i + 1]!;
        for (let j = 0; j < trackedIndices.length; ++j) {
          const v = opposed(
            V.subtract(curr[j]!, prev[j]!),
            V.subtract(next[j]!, curr[j]!),
          );
          if (v > worst) worst = v;
        }
      }
      return worst;
    };
    const plainReversal = peakReversal(plain);
    const limit = 0.045;
    if (plainReversal <= limit) return plain;
    // Joint-space unfolding of a deeply flexed arm can bulge the forearm out
    // and snap it back across consecutive 24 Hz frames. Guide the span through
    // a ROM-admitted midpoint (Cartesian midpoint via Flash & Hogan 1985 or
    // staggered shoulder/elbow timing) while preserving endpoint rest continuity.
    const startActor = actors[0]!;
    const endActor = actors[actors.length - 1]!;
    const midTime = (spanStart + spanEnd) / 2;
    const midActor = base({ filmSecond: midTime });
    if (!midActor?.bones) return plain;
    const openPose = openingPose ??
      startActor.motion?.pose ??
      { skeleton: skeletonId, root: null, joints: [] };
    const closePose = closurePose ??
      endActor.motion?.pose ??
      { skeleton: skeletonId, root: null, joints: [] };
    const openBones = resolvePose(openPose);
    const closeBones = resolvePose(closePose);
    const openWrist = Rigid.prepareCompose(startActor.root)(
      Rigid.bone(openBones[handIndex]!),
    );
    const closeWrist = Rigid.prepareCompose(endActor.root)(
      Rigid.bone(closeBones[handIndex]!),
    );
    const openElbow = Rigid.preparePoint(startActor.root)(
      openBones[elbowIndex]!.worldPosition,
    );
    const closeElbow = Rigid.preparePoint(endActor.root)(
      closeBones[elbowIndex]!.worldPosition,
    );
    const midBase = midActor.motion?.pose ??
      { skeleton: skeletonId, root: null, joints: [] };
    const midPoint = V.prepareLerp(openWrist.position, closeWrist.position)(
      0.5,
    );
    const midRot = Q.prepareSlerp(openWrist.rotation, closeWrist.rotation)(0.5);
    const midBend = V.prepareLerp(openElbow, closeElbow)(0.5);
    const openJoints = new Map(openPose.joints.map((j) => [j.bone, j]));
    const closeJoints = new Map(closePose.joints.map((j) => [j.bone, j]));
    const isAdmitted = (candidate: typeof plain): boolean => {
      for (let k = 1; k < 8; ++k) {
        const t = spanStart + (spanEnd - spanStart) * (k / 8);
        const sample = candidate(t, midBase, midActor.root);
        for (const { bone, scan } of armScans) {
          if (!scan) continue;
          const joint = sample.pose.joints.find((item) => item.bone === bone);
          if (!joint) continue;
          let romFail = false;
          scan(joint, (_axis, _actual, excess) => {
            if (excess > Rom.ROM_TOLERANCE) romFail = true;
          });
          if (romFail) return false;
        }
        if (self) {
          const frames = new Map<string, Frame>();
          for (const { bone, index } of slots) {
            const item = sample.bones[index];
            if (item) frames.set(bone, Rigid.bone(item));
          }
          if (
            (self(frames, frames)?.depth ??
            0) >
            Film.FILM_SELF - Film.FILM_REFINEMENT
          )
            return false;
        }
      }
      return true;
    };
    const candidates: IAutoMoviePose[] = [];
    for (const swivel of [0, 20, -20, 40, -40, 60, -60]) {
      const bend = swivel === 0
        ? midBend
        : (rotateSwivelPole(midActor, side, midPoint, swivel) ?? midBend);
      const fittedMid = fit(
        midActor.root,
        midBase,
        midActor.bones,
        {
          point: midPoint,
          rotation: midRot,
          bend,
          reach: "exact",
        },
        action,
      );
      if (fittedMid.success) {
        const midJoints = new Map(
          fittedMid.value.pose.joints.map((j) => [j.bone, j]),
        );
        for (const alpha of [1, 0.75, 0.5]) {
          candidates.push({
            skeleton: skeletonId,
            root: null,
            joints: armBones.map((bone) => {
              const a = openJoints.get(bone);
              const b = closeJoints.get(bone);
              const m = midJoints.get(bone);
              const blendAxis = (
                field: "flexion" | "abduction" | "twist",
              ): number => {
                const neutral = AutoMovieHumanoidRestFrame[bone]?.[field]?.neutral ?? 0;
                const avg = 0.5 * ((a?.[field] ?? neutral) + (b?.[field] ?? neutral));
                return avg + alpha * ((m?.[field] ?? avg) - avg);
              };
              return {
                bone,
                flexion: blendAxis("flexion"),
                abduction: blendAxis("abduction"),
                twist: blendAxis("twist"),
              };
            }),
          });
        }
        break;
      }
    }
    for (const [upperShare, lowerShare, handShare] of [
      [0.7, 0.3, 0.3],
      [0.8, 0.2, 0.2],
      [0.3, 0.7, 0.7],
      [0.2, 0.8, 0.8],
      [0.65, 0.5, 0.2],
      [0.5, 0.5, 0.15],
      [0.5, 0.5, 0.85],
    ] as const) {
      const shares = [upperShare, lowerShare, handShare] as const;
      candidates.push({
        skeleton: skeletonId,
        root: null,
        joints: armBones.map((bone, idx) => {
          const a = openJoints.get(bone);
          const b = closeJoints.get(bone);
          const s = shares[idx]!;
          const atShare = (
            field: "flexion" | "abduction" | "twist",
          ): number => {
            const neutral = AutoMovieHumanoidRestFrame[bone]?.[field]?.neutral ?? 0;
            const from = a?.[field] ?? neutral;
            const to = b?.[field] ?? neutral;
            return from + s * (to - from);
          };
          return {
            bone,
            flexion: atShare("flexion"),
            abduction: atShare("abduction"),
            twist: atShare("twist"),
          };
        }),
      });
    }
    let bestSpan = plain;
    let bestReversal = plainReversal;
    for (const midpoint of candidates) {
      const candidate = prepareArmPath(
        side,
        rig,
        spanStart,
        spanEnd,
        openingPose,
        closurePose,
        undefined,
        unwind,
        activeFree.collar,
        activeFree.thumb,
        activeFree.digits,
        undefined,
        midpoint,
      );
      if (!isAdmitted(candidate)) continue;
      const rev = peakReversal(candidate);
      if (rev < bestReversal) {
        bestReversal = rev;
        bestSpan = candidate;
        if (rev <= limit) break;
      }
    }
    return bestSpan;
  }
  const enter = makeSpan(start, meet, held ?? entry.motion?.pose, first);
  const spans = [enter];
  const stages = freeArm.stages ?? [{ start: meet, end: leave }];
  let pose = first;
  for (const [index, stage] of stages.entries()) {
    const next = stages[index + 1];
    const until = next?.start ?? end;
    if (stage.end === until) continue;
    const last = stage.start === stage.end ? pose : ((stage.end === leave ? lastPose : undefined)
      ?? boundary({ filmSecond: stage.end, side: "left" }));
    const to = next
      ? boundary({ filmSecond: until })
      : (held ?? exit.motion?.pose);
    // Preserve the requested path and its diagnostic for any inadmissible key.
    if (!last || (next && !to)) return;
    spans.push(makeSpan(stage.end, until, last, to));
    if (to) pose = to;
  }
  const read = (time: number) => spans.find((span) =>
    (span.start < time || span.start === start) && (time < span.end || (release < end && span.end === end)));
  return Object.assign(read, { spans: freeArm.fixed ? spans : undefined });
}
