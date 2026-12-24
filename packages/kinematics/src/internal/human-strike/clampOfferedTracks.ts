import {
  AutoMovieGeometryMath,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { handSite } from "../human-goals/handSite";
import { openPalmThumb } from "../human-hand/openPalmThumb";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRig } from "../performance/retainedRigs";

const up: Vector = { x: 0, y: 1, z: 0 };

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
    const times = new Map(
      row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
    );
    for (const part of parts) {
      if (part.type !== "offerLimb") continue;
      const start = times.get(part.props.start);
      const end = times.get(part.props.end);
      if (start === undefined || end === undefined || start >= end) continue;
      const key = `${row.performer}:${row.action}:${part.props.limb}`;
      const list = windows.get(key) ?? [];
      list.push({ start, end });
      windows.set(key, list);
    }
  }
  if (!windows.size) return tracks;

  return tracks.map((track) => {
    const active = windows.get(`${track.performer}:${track.action}:${track.limb}`);
    if (!active || !track.limb.endsWith("Arm")) return track;
    const rig = context.rigs.get(track.performer);
    const side: AutoMovieHumanSide = track.limb.startsWith("left") ? "left" : "right";
    const handBone: AutoMovieHumanoidBone = `${side}Hand`;
    const lowerBone: AutoMovieHumanoidBone = `${side}LowerArm`;
    const collarBone: AutoMovieHumanoidBone = `${side}Shoulder`;
    const collarMax = (rig?.skeleton?.bones.find((item) => item.bone === collarBone)?.constraint ?? Range[collarBone])?.flexion?.max;
    const palmSite = rig?.sites.get(handSite(side, "palm"));
    const bodyGeom = rig?.geometry ?? rig?.segments ?? rig?.profile;
    if (!rig || !bodyGeom || !palmSite) return track;
    const palm = palmSite;
    // Choose within-ROM open-palm digit angles via the shared open-palm helper.
    const openDigits: { bone: AutoMovieHumanoidBone; flexion: number; abduction: number; twist: number }[] = [];
    const clearedThumb = openPalmThumb(rig, side);
    if (clearedThumb) {
      for (const j of clearedThumb)
        openDigits.push({ bone: j.bone, flexion: j.flexion ?? 0, abduction: j.abduction ?? 0, twist: j.twist ?? 0 });
    }
    if (rig.skeleton) {
      const limitOf = (bone: AutoMovieHumanoidBone) =>
        rig.skeleton!.bones.find((item) => item.bone === bone)?.constraint ?? Range[bone];
      for (const name of ["Index", "Middle", "Ring", "Little"] as const) {
        const mcp: AutoMovieHumanoidBone = `${side}${name}Proximal`;
        const min = limitOf(mcp)?.flexion?.min;
        if (min !== undefined && min < 0)
          openDigits.push({ bone: mcp, flexion: min, abduction: 0, twist: 0 });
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

    const firstStart = active.reduce((min, window) => Math.min(min, window.start), Infinity);
    const lastEnd = active.reduce((max, window) => Math.max(max, window.end), -Infinity);
    const riseSpan = firstStart - track.start;
    const fallSpan = track.end - lastEnd;
    return {
      ...track,
      freeArm: undefined,
      at(instant, owner) {
        const result = track.at(instant, owner);
        if (!result.success || !result.value) return result;
        const t = instant.filmSecond;
        const goal = result.value;
        function alignGoal(
          sampleGoal: NonNullable<typeof result.value>,
          weight: number,
        ) {
          const wristRot = sampleGoal.rotation ?? Q.identity();
          const palmWorldPos = V.add(sampleGoal.point, Q.rotateVector(wristRot, palm.frame.position));
          const palmWorldRot = Q.multiply(wristRot, palm.frame.rotation);
          const palmNormal = Q.rotateVector(palmWorldRot, up);
          const palmForward = Q.rotateVector(palmWorldRot, { x: 0, y: 0, z: 1 });
          const bend = sampleGoal.bend;
          let alignedRot = wristRot;
          let alignedPoint = sampleGoal.point;
          const forearm = V.subtract(sampleGoal.point, bend);
          const proj = V.subtract(forearm, V.scale(palmNormal, V.dot(forearm, palmNormal)));
          if (weight > 0 && V.length(proj) > 0) {
            const want = V.normalize(proj);
            const sin = V.dot(palmNormal, V.cross(palmForward, want));
            const cos = V.dot(palmForward, want);
            const spin = Q.prepareAxisAngle(palmNormal)(weight * Math.atan2(sin, cos) / Q.DEG2RAD);
            alignedRot = Q.multiply(spin, wristRot);
            alignedPoint = V.subtract(palmWorldPos, Q.rotateVector(alignedRot, palm.frame.position));
          }
          return { bend, alignedPoint, alignedRot };
        }
        const rawW = t < firstStart
          ? (riseSpan > 0 ? (t - track.start) / riseSpan : 1)
          : t > lastEnd
            ? (fallSpan > 0 ? (track.end - t) / fallSpan : 0)
            : 1;
        const clampedW = Math.min(1, Math.max(0, rawW));
        const rollWeight = Unit.smoothstep(clampedW);
        const { bend, alignedPoint, alignedRot } = alignGoal(goal, rollWeight);
        // Open the thumb back into the palm plane during an offered palm press
        // so the thumb tip does not protrude ahead of the palm surface.
        function spreadFor(
          sampleOwner: Reader.ISubject,
          targetWrist: Vector,
          weight: number,
        ) {
          if (
            (!openDigits.length && !(collarMax !== undefined && collarMax > 0)) || weight <= 0 || !rig?.resolve || !rig.skeleton
          )
            return undefined;
          const basePose = sampleOwner.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
          const extras: { bone: AutoMovieHumanoidBone; flexion: number; abduction: number; twist: number }[] = [];
          for (const d of openDigits)
            if (
              !basePose.joints.some((j) => j.bone === d.bone && ((j.flexion ?? 0) !== 0 || (j.abduction ?? 0) !== 0))
            )
              extras.push({ bone: d.bone, flexion: d.flexion * weight, abduction: d.abduction * weight, twist: d.twist * weight });
          if (
            collarMax && collarMax > 0 && !basePose.joints.some((j) => j.bone === collarBone && (j.flexion ?? 0) !== 0)
          ) {
            const cBone = sampleOwner.bones?.[Index[collarBone]];
            const sBone = sampleOwner.bones?.[Index[`${side}UpperArm`]];
            const eBone = sampleOwner.bones?.[Index[lowerBone]];
            const hBone = sampleOwner.bones?.[Index[handBone]];
            if (cBone && sBone && eBone && hBone) {
              const world = Rigid.preparePoint(sampleOwner.root);
              const collarLen = V.distance(cBone.worldPosition, sBone.worldPosition);
              const armSpan = V.distance(sBone.worldPosition, eBone.worldPosition) +
                V.distance(eBone.worldPosition, hBone.worldPosition);
              const deficit = V.distance(world(sBone.worldPosition), targetWrist) - armSpan;
              if (deficit > 0 && collarLen > 0) {
                const need = Math.min(collarMax, 2 * Math.asin(Math.min(1, deficit / (2 * collarLen))) / Q.DEG2RAD);
                extras.push({ bone: collarBone, flexion: need * weight, abduction: 0, twist: 0 });
              }
            }
          }
          if (!extras.length) return undefined;
          const replaced = new Set(extras.map((j) => j.bone));
          const pose = {
            ...basePose,
            joints: [...basePose.joints.filter((j) => !replaced.has(j.bone)), ...extras],
          };
          return { pose, bones: rig.resolve(pose) };
        }
        const fitted = spreadFor(owner, alignedPoint, rollWeight);
        const posedOwner: Reader.ISubject = fitted ? { ...owner, bones: fitted.bones } : owner;

        function computeClamp(
          sampleInstant: Reader.IInstant,
          sampleOwner: Reader.ISubject,
          basePoint: Vector,
          baseRot: Frame["rotation"],
        ): Vector | null {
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
          const stopDepth = Film.FILM_SELF - Film.FILM_REFINEMENT;
          const startDepth = depthAt({ x: 0, y: 0, z: 0 });
          if (startDepth <= stopDepth) return null;
          const palmOut = Q.rotateVector(Q.multiply(baseRot, palm.frame.rotation), up);
          const shoulder = sampleOwner.bones?.[Index[`${side}UpperArm`]];
          if (!shoulder) return null;
          const toShoulder = V.subtract(Rigid.preparePoint(sampleOwner.root)(shoulder.worldPosition), basePoint);
          const projection = V.dot(palmOut, toShoulder);
          const dir = projection < 0 ? V.scale(palmOut, -1) : palmOut;
          // Stop at the closest point on the retraction line to the shoulder.
          // SciPy e29dcb6 scipy/optimize/_bracket.py:35, tests/test_bracket.py:67-83,
          // Zeros/bisect.c:29-42 and tests/test_zeros.py:168-192. Retain the
          // clear endpoint so rounding cannot increase the allowed overlap.
          const limit = Math.abs(projection);
          // Detect degenerate or overflowed retraction span.
          if (limit <= 0 || AutoMovieGeometryMath.overflowsBinary64(limit))
            return null;
          let lo = 0;
          let hi = Math.min(limit, startDepth);
          while (depthAt(V.scale(dir, hi)) > stopDepth) {
            if (hi === limit) return null;
            lo = hi;
            hi = Math.min(limit, hi * 2);
          }
          while (hi - lo > Film.FILM_REFINEMENT) {
            const mid = lo + (hi - lo) / 2;
            if (mid === lo || mid === hi) break;
            if (depthAt(V.scale(dir, mid)) > stopDepth) lo = mid;
            else hi = mid;
          }
          return V.scale(dir, hi);
        }

        const inWindow = active.find(({ start, end }) => start <= t && t <= end);
        if (inWindow) {
          const shift = computeClamp(instant, posedOwner, alignedPoint, alignedRot);
          return { success: true, value: { ...goal, bend, point: shift ? V.add(alignedPoint, shift) : alignedPoint,
            rotation: alignedRot, ...(fitted ? { fitted } : {}) } };
        }
        // After an offer closes, carry its release stop smoothly back to zero on return
        // so the limb withdraws from the contacted surface instead of jumping inward.
        let ended: number | undefined;
        for (const window of active)
          if (window.end < t && (ended === undefined || window.end > ended))
            ended = window.end;
        if (ended !== undefined && track.end > ended) {
          // A direct seek must see the same release geometry as forward play.
          const release = { filmSecond: ended, side: "left" } as const;
          const actor = context.base(track.performer, release);
          if (!actor) return result;
          const atEnd = track.at(release, actor);
          if (!atEnd.success || !atEnd.value) return atEnd;
          const aligned = alignGoal(atEnd.value, 1);
          const spread = spreadFor(actor, aligned.alignedPoint, 1);
          const endOwner = spread ? { ...actor, bones: spread.bones } : actor;
          const shift = computeClamp(release, endOwner, aligned.alignedPoint, aligned.alignedRot);
          if (shift) {
            const u = Math.min(1, Math.max(0, (track.end - t) / (track.end - ended)));
            const s = Unit.smoothstep(u);
            return { success: true, value: { ...goal, bend, point: V.addScaled(alignedPoint, shift, s),
              rotation: alignedRot, ...(fitted ? { fitted } : {}) } };
          }
        }
        return { success: true, value: { ...goal, bend, point: alignedPoint, rotation: alignedRot, ...(fitted ? { fitted } : {}) } };
      },
    };
  });
}

function distalBones(
  rig: IRig,
  root: AutoMovieHumanoidBone,
): readonly AutoMovieHumanoidBone[] {
  const result: AutoMovieHumanoidBone[] = [root];
  for (const [bone, parent] of rig.parents) {
    let cursor = parent;
    while (cursor) {
      if (cursor === root) {
        result.push(bone);
        break;
      }
      cursor = rig.parents.get(cursor) ?? null;
    }
  }
  return result;
}
