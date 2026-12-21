import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range, AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { handSite } from "../human-goals/handSite";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRig } from "../performance/retainedRigs";

const up: Vector = { x: 0, y: 1, z: 0 };

function distalBones(rig: IRig, root: AutoMovieHumanoidBone): readonly AutoMovieHumanoidBone[] {
  const result: AutoMovieHumanoidBone[] = [root];
  for (const [bone, parent] of rig.parents) {
    let cursor = parent;
    while (cursor) {
      if (cursor === root) { result.push(bone); break; }
      cursor = rig.parents.get(cursor) ?? null;
    }
  }
  return result;
}

/** Stop offered driven limbs where they first meet another performer's body surface. */
export function clampOfferedTracks(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  tracks: readonly IGoalTrack[],
): readonly IGoalTrack[] {
  const humans = snapshot.timing.humans ?? [];
  const windows = new Map<string, { start: number; end: number }[]>();
  for (const { row, parts } of humans) {
    if (!context.actors.has(row.performer)) continue;
    const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
    for (const part of parts) {
      if (part.type !== "offerLimb") continue;
      const start = times.get(part.props.start);
      const end = times.get(part.props.end);
      if (start === undefined || end === undefined || !(start < end)) continue;
      const key = `${row.performer}:${part.props.limb}`;
      const list = windows.get(key) ?? [];
      list.push({ start, end });
      windows.set(key, list);
    }
  }
  if (!windows.size) return tracks;

  return tracks.map((track) => {
    const active = windows.get(`${track.performer}:${track.limb}`);
    if (!active || !track.limb.endsWith("Arm")) return track;
    const rig = context.rigs.get(track.performer);
    const side: AutoMovieHumanSide = track.limb.startsWith("left") ? "left" : "right";
    const handBone: AutoMovieHumanoidBone = `${side}Hand`;
    const lowerBone: AutoMovieHumanoidBone = `${side}LowerArm`;
    const collarBone: AutoMovieHumanoidBone = `${side}Shoulder`;
    const collarMax = (rig?.skeleton?.bones.find((item) => item.bone === collarBone)?.constraint ?? Range[collarBone])?.flexion?.max;
    const collarAdvance = collarMax !== undefined && collarMax > 0 && rig?.resolve && rig?.skeleton ? collarMax * 0.5 : undefined;
    const lowerFlexAxis = Axes[lowerBone]?.flexion
      ? V.scale(Axes[lowerBone]!.flexion, Rest[lowerBone]?.flexion?.sign ?? 1) : undefined;
    const palmSite = rig?.sites.get(handSite(side, "palm"));
    const bodyGeom = rig?.geometry ?? rig?.segments ?? rig?.profile;
    if (!rig || !bodyGeom || !palmSite) return track;
    const palm = palmSite;
    // Choose within-ROM open-palm digit angles that keep thumb and fingertips
    // behind the palm surface plane so the palm itself makes first contact.
    const openDigits: { bone: AutoMovieHumanoidBone; flexion: number; abduction: number; twist: number }[] = [];
    if (rig.resolve && rig.skeleton) {
      const thumbMeta: AutoMovieHumanoidBone = `${side}ThumbMetacarpal`;
      const thumbProx: AutoMovieHumanoidBone = `${side}ThumbProximal`;
      const thumbDist: AutoMovieHumanoidBone = `${side}ThumbDistal`;
      const limitOf = (bone: AutoMovieHumanoidBone) =>
        rig.skeleton!.bones.find((item) => item.bone === bone)?.constraint ?? Range[bone];
      const metaLimit = limitOf(thumbMeta);
      const proxLimit = limitOf(thumbProx);
      const distLimit = limitOf(thumbDist);
      const palmN = Q.rotateVector(palm.frame.rotation, up);
      const thumbScore = (joints: typeof openDigits) => {
        const bones = rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints });
        const h = bones[Index[handBone]];
        if (!h) return Infinity;
        const inv = Rigid.prepareRelative(Rigid.bone(h));
        let worst = -Infinity;
        for (const b of [thumbMeta, thumbProx, thumbDist]) {
          const resolved = bones[Index[b]];
          if (!resolved) continue;
          const rel = inv(Rigid.bone(resolved)).position;
          const proj = V.dot(V.subtract(rel, palm.frame.position), palmN);
          if (proj > worst) worst = proj;
        }
        return worst;
      };
      if (metaLimit?.flexion) {
        const scanMeta = Rom.prepareScanJointRom(thumbMeta, metaLimit);
        const admitMeta = (mf: number, ma: number) => {
          let ok = true;
          scanMeta({ bone: thumbMeta, flexion: mf, abduction: ma, twist: 0 }, (_a, _v, excess) => {
            if (excess > 0) ok = false;
          });
          return ok;
        };
        let bestScore = thumbScore([]);
        let bestJoints: typeof openDigits = [];
        const flexOpts = [0, metaLimit.flexion.min, metaLimit.flexion.min * 0.8];
        const abdOpts = metaLimit.abduction
          ? [0, metaLimit.abduction.min * 0.5, metaLimit.abduction.max * 0.5, metaLimit.abduction.max * 0.75] : [0];
        const proxOpts = proxLimit?.flexion ? [0, proxLimit.flexion.min] : [0];
        const distOpts = distLimit?.flexion ? [0, distLimit.flexion.min] : [0];
        for (const mf of flexOpts) for (const ma of abdOpts) {
          if (!admitMeta(mf, ma)) continue;
          for (const pf of proxOpts) for (const df of distOpts) {
            const cand: typeof openDigits = [
              { bone: thumbMeta, flexion: mf, abduction: ma, twist: 0 },
              ...(pf !== 0 ? [{ bone: thumbProx, flexion: pf, abduction: 0, twist: 0 }] : []),
              ...(df !== 0 ? [{ bone: thumbDist, flexion: df, abduction: 0, twist: 0 }] : []),
            ];
            const score = thumbScore(cand);
            if (score < bestScore) { bestScore = score; bestJoints = cand; }
          }
        }
        openDigits.push(...bestJoints);
      }
      for (const name of ["Index", "Middle", "Ring", "Little"] as const) {
        const mcp: AutoMovieHumanoidBone = `${side}${name}Proximal`;
        const min = limitOf(mcp)?.flexion?.min;
        if (min !== undefined && min < 0) openDigits.push({ bone: mcp, flexion: min, abduction: 0, twist: 0 });
      }
    }
    const ownBones = new Set<string>(distalBones(rig, handBone));
    const ownSegments = bodyGeom.segments.filter(({ bone, shapes }) => ownBones.has(bone) && shapes.length);
    if (!ownSegments.length) return track;

    const others: {
      id: string;
      pairs: {
        ownBone: AutoMovieHumanoidBone;
        otherBone: AutoMovieHumanoidBone;
        distance: ReturnType<typeof Geometry.preparePhysicalShapePairDistance>;
      }[];
    }[] = [];
    for (const otherId of context.actors) {
      if (otherId === track.performer) continue;
      const otherRig = context.rigs.get(otherId);
      const otherGeom = otherRig?.geometry ?? otherRig?.segments ?? otherRig?.profile;
      if (!otherGeom) continue;
      const pairs: typeof others[number]["pairs"] = [];
      for (const a of ownSegments) for (const sa of a.shapes)
        for (const b of otherGeom.segments) if (b.shapes.length)
          for (const sb of b.shapes)
            pairs.push({
              ownBone: a.bone as AutoMovieHumanoidBone,
              otherBone: b.bone as AutoMovieHumanoidBone,
              distance: Geometry.preparePhysicalShapePairDistance(sa, sb),
            });
      if (pairs.length) others.push({ id: otherId, pairs });
    }
    if (!others.length) return track;

    const releaseShifts = new Map<number, Vector>();
    return {
      ...track,
      freeArm: undefined,
      at(instant, owner) {
        const result = track.at(instant, owner);
        if (!result.success || !result.value) return result;
        const t = instant.filmSecond;
        const goal = result.value;
        function alignGoal(sampleOwner: Reader.ISubject, sampleGoal: NonNullable<typeof result.value>, weight: number) {
          const wristRot = sampleGoal.rotation ?? Q.identity();
          const palmWorldPos = V.add(sampleGoal.point, Q.rotateVector(wristRot, palm.frame.position));
          const palmWorldRot = Q.multiply(wristRot, palm.frame.rotation);
          const palmNormal = Q.rotateVector(palmWorldRot, up);
          const palmForward = Q.rotateVector(palmWorldRot, { x: 0, y: 0, z: 1 });
          let bend = sampleGoal.bend;
          const ownerLower = sampleOwner.bones?.[Index[lowerBone]];
          const ownerHandBase = sampleOwner.bones?.[Index[handBone]];
          const ownerShoulder = sampleOwner.bones?.[Index[`${side}UpperArm`]];
          if (lowerFlexAxis && ownerLower && ownerHandBase) {
            const lowerPos = Rigid.preparePoint(sampleOwner.root)(ownerLower.worldPosition);
            const handPos = Rigid.preparePoint(sampleOwner.root)(ownerHandBase.worldPosition);
            const axisWorld = Q.rotateVector(Q.multiply(sampleOwner.root.rotation, ownerLower.worldRotation), lowerFlexAxis);
            const perp = V.cross(V.subtract(handPos, lowerPos), axisWorld);
            if (V.length(perp) > 1e-6) bend = V.addScaled(lowerPos, V.normalize(perp), 0.15);
          }
          if (ownerShoulder && weight > 0) {
            const shoulderPos = Rigid.preparePoint(sampleOwner.root)(ownerShoulder.worldPosition);
            const lateral = Q.rotateVector(sampleOwner.root.rotation, { x: side === "left" ? 0.14 : -0.14, y: 0, z: 0 });
            const pressPole: Vector = V.add(
              { x: shoulderPos.x, y: palmWorldPos.y - 0.02, z: (shoulderPos.z + palmWorldPos.z) * 0.5 },
              lateral,
            );
            bend = V.prepareLerp(bend, pressPole)(weight);
          }
          let alignedRot = wristRot;
          let alignedPoint = sampleGoal.point;
          const forearm = V.subtract(sampleGoal.point, bend);
          const proj = V.subtract(forearm, V.scale(palmNormal, V.dot(forearm, palmNormal)));
          if (weight > 0 && V.length(proj) > 1e-4) {
            const want = V.normalize(proj);
            const sin = V.dot(palmNormal, V.cross(palmForward, want));
            const cos = V.dot(palmForward, want);
            const spin = Q.prepareAxisAngle(palmNormal)(weight * Math.atan2(sin, cos) / Q.DEG2RAD);
            alignedRot = Q.multiply(spin, wristRot);
            alignedPoint = V.subtract(palmWorldPos, Q.rotateVector(alignedRot, palm.frame.position));
          }
          return { bend, alignedPoint, alignedRot };
        }
        const rampIn = Math.min(0.2, Math.max(0.05, (track.end - track.start) * 0.2));
        const rampOut = Math.min(0.2, Math.max(0.05, (track.end - track.start) * 0.2));
        const rawW = t < track.start + rampIn
          ? (t - track.start) / rampIn
          : t > track.end - rampOut
            ? (track.end - t) / rampOut
            : 1;
        const clampedW = Math.min(1, Math.max(0, rawW));
        const rollWeight = clampedW * clampedW * (3 - 2 * clampedW);
        const { bend, alignedPoint, alignedRot } = alignGoal(owner, goal, rollWeight);
        // Open the thumb back into the palm plane during an offered palm press
        // so the thumb tip does not protrude ahead of the palm surface.
        function spreadFor(sampleOwner: Reader.ISubject, weight: number) {
          if ((!openDigits.length && collarAdvance === undefined) || !(weight > 0) || !rig?.resolve || !rig.skeleton) return undefined;
          const basePose = sampleOwner.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
          const extras: { bone: AutoMovieHumanoidBone; flexion: number; abduction: number; twist: number }[] = [];
          for (const d of openDigits)
            if (!basePose.joints.some((j) => j.bone === d.bone && ((j.flexion ?? 0) !== 0 || (j.abduction ?? 0) !== 0)))
              extras.push({ bone: d.bone, flexion: d.flexion * weight, abduction: d.abduction * weight, twist: d.twist * weight });
          if (collarAdvance !== undefined && !basePose.joints.some((j) => j.bone === collarBone && (j.flexion ?? 0) !== 0))
            extras.push({ bone: collarBone, flexion: collarAdvance * weight, abduction: 0, twist: 0 });
          if (!extras.length) return undefined;
          const replaced = new Set(extras.map((j) => j.bone));
          const pose = {
            ...basePose,
            joints: [...basePose.joints.filter((j) => !replaced.has(j.bone)), ...extras],
          };
          return { pose, bones: rig.resolve(pose) };
        }
        const fitted = spreadFor(owner, rollWeight);
        const posedOwner: Reader.ISubject = fitted ? { ...owner, bones: fitted.bones } : owner;

        function computeClamp(sampleInstant: Reader.IInstant, sampleOwner: Reader.ISubject, basePoint: Vector, baseRot: Frame["rotation"]): Vector | null {
          const ownerHand = sampleOwner.bones?.[Index[handBone]];
          if (!ownerHand) return null;
          const relToHand = new Map<AutoMovieHumanoidBone, Frame>();
          const handLocal = Rigid.bone(ownerHand);
          const invHand = Rigid.prepareRelative(handLocal);
          for (const a of ownSegments) {
            const b = a.bone as AutoMovieHumanoidBone;
            const resolved = sampleOwner.bones?.[Index[b]];
            if (resolved) relToHand.set(b, b === handBone ? { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }
              : invHand(Rigid.bone(resolved)));
          }
          const otherFrames = new Map<string, Map<AutoMovieHumanoidBone, Frame>>();
          for (const other of others) {
            const actor = context.base(other.id, sampleInstant);
            if (!actor?.bones) continue;
            const map = new Map<AutoMovieHumanoidBone, Frame>();
            const compose = Rigid.prepareCompose(actor.root);
            for (const { otherBone } of other.pairs) {
              if (map.has(otherBone)) continue;
              const resolved = actor.bones[Index[otherBone]];
              if (resolved) map.set(otherBone, compose(Rigid.bone(resolved)));
            }
            otherFrames.set(other.id, map);
          }
          const baseFrame: Frame = { position: basePoint, rotation: baseRot };
          function depthAt(shift: Vector): number {
            const shifted: Frame = { position: V.add(baseFrame.position, shift), rotation: baseFrame.rotation };
            const compose = Rigid.prepareCompose(shifted);
            const posed = new Map<AutoMovieHumanoidBone, Frame>();
            for (const [b, rel] of relToHand) posed.set(b, compose(rel));
            let maxDepth = 0;
            for (const other of others) {
              const map = otherFrames.get(other.id);
              if (!map) continue;
              for (const pair of other.pairs) {
                const fa = posed.get(pair.ownBone);
                const fb = map.get(pair.otherBone);
                if (!fa || !fb) continue;
                const gap = pair.distance(fa, fb, -maxDepth);
                if (-gap > maxDepth) maxDepth = -gap;
              }
            }
            return maxDepth;
          }
          const stopDepth = 0.0095;
          const startDepth = depthAt({ x: 0, y: 0, z: 0 });
          if (!(startDepth > stopDepth)) return null;
          const palmOut = Q.rotateVector(Q.multiply(baseRot, palm.frame.rotation), up);
          const shoulder = sampleOwner.bones?.[Index[`${side}UpperArm`]];
          const toShoulder = shoulder
            ? V.subtract(Rigid.preparePoint(sampleOwner.root)(shoulder.worldPosition), basePoint)
            : V.scale(palmOut, -1);
          const dir = V.dot(palmOut, toShoulder) < 0 ? V.scale(palmOut, -1) : palmOut;
          let lo = 0;
          let hi = Math.max(0.05, startDepth * 2);
          for (let i = 0; i < 6 && depthAt(V.scale(dir, hi)) > stopDepth; ++i) hi *= 2;
          if (depthAt(V.scale(dir, hi)) > stopDepth) return null;
          for (let i = 0; i < 24; ++i) {
            const mid = (lo + hi) / 2;
            if (depthAt(V.scale(dir, mid)) > stopDepth) lo = mid;
            else hi = mid;
          }
          return V.scale(dir, hi);
        }

        const inWindow = active.find(({ start, end }) => start <= t && t <= end);
        if (inWindow) {
          const shift = computeClamp(instant, posedOwner, alignedPoint, alignedRot);
          if (shift && t === inWindow.end) releaseShifts.set(inWindow.end, shift);
          return { success: true, value: { ...goal, bend, point: shift ? V.add(alignedPoint, shift) : alignedPoint,
            rotation: alignedRot, ...(fitted ? { fitted } : {}) } };
        }
        // After an offer closes, carry its release stop smoothly back to zero on return
        // so the limb withdraws from the contacted surface instead of jumping inward.
        const ended = active.filter(({ end }) => end < t).sort((a, b) => b.end - a.end)[0];
        if (ended && track.end > ended.end) {
          let shift = releaseShifts.get(ended.end);
          if (shift === undefined) {
            const atEnd = track.at({ filmSecond: ended.end, side: "left" }, owner);
            if (atEnd.success && atEnd.value) {
              const endAligned = alignGoal(owner, atEnd.value, 1);
              const endSpread = spreadFor(owner, 1);
              const endOwner: Reader.ISubject = endSpread ? { ...owner, bones: endSpread.bones } : owner;
              shift = computeClamp({ filmSecond: ended.end, side: "left" }, endOwner, endAligned.alignedPoint, endAligned.alignedRot)
                ?? { x: 0, y: 0, z: 0 };
              releaseShifts.set(ended.end, shift);
            }
          }
          if (shift && (shift.x || shift.y || shift.z)) {
            const u = Math.min(1, Math.max(0, (track.end - t) / (track.end - ended.end)));
            const s = u * u * (3 - 2 * u);
            return { success: true, value: { ...goal, bend, point: V.addScaled(alignedPoint, shift, s),
              rotation: alignedRot, ...(fitted ? { fitted } : {}) } };
          }
        }
        return { success: true, value: { ...goal, bend, point: alignedPoint, rotation: alignedRot, ...(fitted ? { fitted } : {}) } };
      },
    };
  });
}
