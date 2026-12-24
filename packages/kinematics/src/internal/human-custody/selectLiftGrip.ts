import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { limbFitViolation } from "../human-goals/limbFitViolation";
import { solveContactSpin } from "../human-goals/solveContactSpin";
import { digitChains } from "../human-hand/digitChains";
import type { IRig } from "../performance/retainedRigs";
import type { CoupledGripManifold } from "./CoupledGripManifold";
import type { ICoupledGripKey } from "./ICoupledGripKey";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { SelectLiftGripResult } from "./SelectLiftGripResult";
import { handleWraps } from "./handleWraps";
import { prepareRigidPath } from "./prepareRigidPath";
import { solveCoupledGrip } from "./solveCoupledGrip";
import { transverseGrip } from "./transverseGrip";
import { transverseWrap } from "./transverseWrap";

/** Choose one attachment that fits every authored key of the lift. */
export function selectLiftGrip(
  context: Pick<ICustodyAction, "row" | "base">, rig: IRig, side: AutoMovieHumanSide,
  owner: Reader.ISubject, grip: Frame, handle: Frame, keys: readonly IFrameKey[],
  ball: boolean, diameter?: number, opposed = false,
  precisionRound = false, extraFrames?: readonly IFrameKey[], maxAlong?: number,
  transitionChecks?: readonly {
    readonly basePose: IAutoMoviePose;
    readonly restPose: IAutoMoviePose;
    readonly u: number;
  }[],
): SelectLiftGripResult {
  if (!rig.skeleton || !rig.human)
    return { status: "missingEvidence", target: side, reason: "The performer has no human articulated rig." };
  const fit = prepareLimbFit(rig, `${side}Arm`);
  if (!fit)
    return { status: "missingEvidence", target: `${side}Arm`, reason: "The reaching arm lacks a complete joint chain." };
  const skeletonId = rig.skeleton.id;
  const parent = Rigid.prepareParent(grip);
  const elbow = Index[`${side}LowerArm`];
  const frames = keys.filter(({ time }) => time <= context.row.interval.end).map(
    ({ time, pose, carrySocket }, index) => ({
      time,
      place: Rigid.prepareCompose(pose),
      rotation: pose.rotation,
      carrySocket,
      actor: index === 0
        ? owner
        : context.base(owner.id, { filmSecond: time, side: "left" }),
    }),
  );
  const elbowWorld = owner.bones?.[elbow]
    ? Rigid.preparePoint(owner.root)(owner.bones[elbow]!.worldPosition)
    : undefined;
  const extras = (extraFrames ?? []).map((
    { time, pose, carrySocket, spin, opening },
  ) => ({
    time, carrySocket, spin, opening, place: Rigid.prepareCompose(pose),
    actor: context.base(owner.id, { filmSecond: time, side: "left" }) ?? context.base(owner.id, { filmSecond: time }),
  }));
  const options: Frame[] = opposed
    ? handleWraps(side, handle, {
        includeRaw: true,
        world: frames[0]?.place(handle),
        elbow: elbowWorld,
      })
    : [handle];
  if (opposed && frames.length > 1) {
    const last = frames.at(-1)!;
    const lastElbow = last.actor?.bones?.[elbow]
      ? Rigid.preparePoint(last.actor.root)(
          last.actor.bones[elbow]!.worldPosition,
        )
      : elbowWorld;
    if (lastElbow) {
      for (
        const candidate of
        handleWraps(side, handle, { world: last.place(handle), elbow: lastElbow }).slice(4)
      )
        options.push(candidate);
    }
  }
  if (opposed) {
    // Axis-aligned palm-inward candidates come from handleWraps above.
  } else if (ball) {
    // A sphere admits every diameter. Aim the neutral wrist-to-grip vector
    // from shoulder to centre, then test opposing palm orientations.
    const hand = Index[`${side}Hand`];
    const upper = Index[`${side}UpperArm`];
    if (!V.length(grip.position))
      return { status: "missingEvidence", target: side, reason: "The grip socket lies at the wrist origin." };
    // Only entry and exit propose candidates, keeping work linear in key count.
    for (
      const { actor, place, rotation } of
      frames.length > 1 ? [frames[0]!, frames.at(-1)!] : frames
    ) {
      const wrist = actor?.bones?.[hand];
      const shoulder = actor?.bones?.[upper];
      if (!actor || !wrist || !shoulder)
        return { status: "missingEvidence", target: owner.id, reason: "A key actor lacks posed shoulder or wrist bones." };
      const centre = place(handle).position;
      const ray = V.subtract(
        centre,
        Rigid.preparePoint(actor.root)(shoulder.worldPosition),
      );
      if (!V.length(ray)) continue;
      const axis = V.normalize(ray);
      const rest = Q.multiply(actor.root.rotation, wrist.worldRotation);
      const swing = Rotation.prepareShortestArcFrom(Q.rotateVector(rest, V.normalize(grip.position)))(
        axis,
      );
      const aligned = Q.multiply(swing, Q.multiply(rest, grip.rotation));
      const local = Q.inverse(rotation);
      const turn = Q.prepareAxisAngle(axis);
      for (const angle of [0, 90, -90, 180])
        options.push({ position: handle.position, rotation: Q.multiply(local, Q.multiply(turn(angle), aligned)) });
    }
  } else if (diameter !== undefined) {
    // Rotate the measured wrist offset into the performer's sagittal plane and
    // along the measured shoulder-to-handle ray at closure and carry/downstream
    // keys. Both palms and shaft directions are tested on the same rigid wrap.
    const world = frames[0]!.place(handle);
    const direction = Q.rotateVector(
      Q.multiply(Q.inverse(world.rotation), owner.root.rotation),
      { x: 0, y: 0, z: 1 },
    );
    const local = Rigid.prepareRelative(handle);
    const hasSagittal = Math.hypot(direction.y, direction.z) > 1e-4;
    const sagittalAngle = hasSagittal
      ? Math.atan2(direction.z, direction.y) / Q.DEG2RAD
      : undefined;
    const shoulderOf = (
      actor: Reader.ISubject | undefined,
      place: (f: Frame) => Frame,
    ): number | undefined => {
      const sh = actor?.bones?.[Index[`${side}UpperArm`]];
      if (!actor || !sh) return undefined;
      const axis = Rigid.prepareRelative(place(handle))({
        position: Rigid.preparePoint(actor.root)(sh.worldPosition),
        rotation: actor.root.rotation,
      }).position;
      return Math.hypot(axis.y, axis.z) > 1e-4
        ? Math.atan2(axis.z, axis.y) / Q.DEG2RAD
        : undefined;
    };
    const closeAim = shoulderOf(owner, frames[0]!.place);
    const endFrame = extras.at(-1) ??
      (frames.length > 1 ? frames.at(-1) : undefined);
    const endAim = endFrame
      ? shoulderOf(endFrame.actor, endFrame.place)
      : undefined;
    const addBisect = (
      list: number[],
      a: number | undefined,
      b: number | undefined,
    ): void => {
      if (a === undefined || b === undefined) return;
      const sx = Math.cos(a * Q.DEG2RAD) + Math.cos(b * Q.DEG2RAD);
      const sy = Math.sin(a * Q.DEG2RAD) + Math.sin(b * Q.DEG2RAD);
      const mid = Math.hypot(sx, sy) > 1e-6
        ? Math.atan2(sy, sx) / Q.DEG2RAD
        : a + 90;
      list.push(mid, mid + 180, mid + 90, mid - 90);
    };
    for (const sign of [1, -1]) {
      const point = parent(
        local(transverseGrip(handle, diameter, sign, 0)),
      ).position;
      const offset = Math.atan2(point.z, point.y) / Q.DEG2RAD;
      const radius = Math.hypot(point.y, point.z);
      const tangent = radius > diameter / 2
        ? Math.asin(diameter / (2 * radius)) / Q.DEG2RAD
        : 0;
      const angles: number[] = [];
      if (sagittalAngle !== undefined) {
        const roll = sagittalAngle - offset;
        angles.push(
          ...(tangent ? [roll, roll + tangent, roll - tangent, roll + 180] : [roll, roll + 180]),
        );
        angles.push(roll + 90, roll - 90);
      }
      if (closeAim !== undefined) {
        const top = closeAim - offset;
        angles.push(top, top + 180, top + 90, top - 90);
        if (tangent) angles.push(top + tangent, top - tangent);
      }
      if (endAim !== undefined) {
        const endRoll = endAim - offset;
        angles.push(endRoll, endRoll + 180);
      }
      addBisect(
        angles,
        closeAim !== undefined ? closeAim - offset : undefined,
        endAim !== undefined
          ? endAim - offset
          : sagittalAngle !== undefined
            ? sagittalAngle - offset
            : undefined,
      );
      for (const degrees of angles)
        options.push(transverseGrip(handle, diameter, sign, degrees));
    }
  } else {
    // A half turn exchanges the opposing pinch pads.
    const half = { x: 1, y: 0, z: 0, w: 0 };
    options.push({
      position: handle.position,
      rotation: Q.multiply(handle.rotation, half),
    });
    if (precisionRound) {
      const shoulder = owner.bones?.[Index[`${side}UpperArm`]];
      const world = frames[0]!.place(handle);
      const aim = shoulder ? Rigid.prepareRelative(world)({
        position: Rigid.preparePoint(owner.root)(shoulder.worldPosition), rotation: owner.root.rotation,
      }).position : { x: 0, y: 1, z: 0 };
      const baseDeg = Math.atan2(aim.z, aim.y) / Q.DEG2RAD;
      const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
      const flips: readonly Frame["rotation"][] = [
        Q.identity(),
        { x: 0, y: 0, z: 1, w: 0 },
        transverseWrap(1),
        transverseWrap(-1),
      ];
      for (const flip of flips) {
        for (
          const deg of
          [baseDeg, baseDeg + 180, baseDeg + 90, baseDeg - 90, 90, -90]
        ) {
          options.push({
            position: handle.position,
            rotation: Q.multiply(handle.rotation, Q.multiply(roll(deg), flip)),
          });
        }
      }
    }
  }
  const shoulderPos = owner.bones?.[Index[`${side}UpperArm`]]?.worldPosition;
  const elbowPos = owner.bones?.[elbow]?.worldPosition;
  const upper = shoulderPos && elbowPos ? V.distance(shoulderPos, elbowPos) : 0;
  const elbowStepLimit = 2 *
    upper *
    Math.sin(Film.FILM_SITE_ATTITUDE * Q.DEG2RAD / 2);
  const geometry = rig.geometry ?? rig.segments ?? rig.profile;
  const armBones = new Set<string>([
    `${side}UpperArm`,
    `${side}LowerArm`,
    `${side}Hand`,
  ]);
  for (const chain of Object.values(digitChains(side))) {
    for (const bone of chain) armBones.add(bone);
  }
  const selfPairs = geometry
    ? preparePairs(geometry, null, armBones, true)
    : undefined;
  const slots = geometry
    ? geometry.segments.filter((s) => s.shapes.length).map(({ bone }) => ({
        bone,
        index: Index[bone as Bone],
      }))
    : [];
  const clearanceLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;
  const selfDepthOf = (bones: IAutoMovieResolvedBones): number => {
    if (!selfPairs) return 0;
    const map = new Map<string, Frame>();
    for (const { bone, index } of slots) {
      const b = bones[index];
      if (b) map.set(bone, Rigid.bone(b));
    }
    return selfPairs(map, map)?.depth ?? 0;
  };
  const carryInteriorDepth = (
    poseA: IAutoMoviePose,
    poseB: IAutoMoviePose,
  ): number => {
    if (!selfPairs || !rig.resolve) return 0;
    const armSet = new Set<Bone>([
      `${side}UpperArm`,
      `${side}LowerArm`,
      `${side}Hand`,
    ]);
    const mapA = new Map(poseA.joints.map((j) => [j.bone, j]));
    const mapB = new Map(poseB.joints.map((j) => [j.bone, j]));
    const baseJoints = poseA.joints.filter((j) => !armSet.has(j.bone));
    let worst = 0;
    for (const u of [0.25, 0.5, 0.75]) {
      const joints = [...baseJoints];
      for (const bone of armSet) {
        const ja = mapA.get(bone);
        const jb = mapB.get(bone);
        const af = ja?.flexion ??
          0, aa = ja?.abduction ??
          0, at = ja?.twist ??
          0;
        const bf = jb?.flexion ??
          0, ba = jb?.abduction ??
          0, bt = jb?.twist ??
          0;
        joints.push({
          bone,
          flexion: af + (bf - af) * u,
          abduction: aa + (ba - aa) * u,
          twist: at + (bt - at) * u,
        });
      }
      worst = Math.max(worst, selfDepthOf(rig.resolve({ ...poseA, joints })));
    }
    return worst;
  };
  let bestFilmClear: Extract<SelectLiftGripResult, { readonly status: "admitted" }> | undefined;
  const first = keys[0], next = keys[1];
  // Read the same minimum-jerk trajectory as the hold, including the
  // acceleration extrema and peak velocity. Reuse these poses across wraps.
  const lift = precisionRound && first && next && !next.carrySocket && frames.length >= 2
    ? prepareRigidPath([first, next])
    : undefined;
  const liftSamples = new Map<number, { actor: Reader.ISubject | undefined; pose: Frame }>();
  const sample = (time: number) => {
    let value = liftSamples.get(time);
    if (!value) {
      value =
        { actor: context.base(owner.id, { filmSecond: time }), pose: lift!(time) };
      liftSamples.set(time, value);
    }
    return value;
  };
  let bestWitness: {
    keyIndex: number;
    keyTime: number;
    positionErrorMetres: number;
    romExcessDegrees: number;
    score: number;
  } | undefined;
  const recordMiss = (
    keyIndex: number,
    keyTime: number,
    res: ReturnType<NonNullable<ReturnType<typeof prepareLimbFit>>>,
  ): void => {
    const obs = res.value?.observation;
    const posErr = obs?.positionErrorMetres ?? Infinity;
    const romErr = obs
      ? obs.limits.reduce((m, l) => Math.max(m, l.excessDegrees), 0)
      : Infinity;
    const score = posErr / 0.001 + romErr;
    if (!bestWitness || score < bestWitness.score)
      bestWitness =
        { keyIndex, keyTime, positionErrorMetres: posErr, romExcessDegrees: romErr, score };
  };
  for (const local of options) {
    const poses: IAutoMoviePose[] = [];
    const elbows: Frame["position"][] = [];
    let maxSelfDepth = 0;
    for (
      const [keyIndex, { time, place, actor, carrySocket }] of
      frames.entries()
    ) {
      const middle = actor?.bones?.[elbow];
      if (!actor?.bones || !middle)
        return {
          status: "missingEvidence",
          target: owner.id,
          reason: `The performer lacks posed arm bones at lift key ${keyIndex} (${time.toFixed(3)} s).`,
        };
      const wrist = parent(carrySocket ?? place(local));
      const result = fit(
        actor.root,
        actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
        actor.bones,
        {
          point: wrist.position,
          rotation: wrist.rotation,
          reach: "exact",
          bend: Rigid.preparePoint(actor.root)(middle.worldPosition),
          contact: grip.position,
        },
        context.row.action,
      );
      if (!result.success) {
        recordMiss(keyIndex, time, result);
        break;
      }
      maxSelfDepth = Math.max(maxSelfDepth, selfDepthOf(result.value.bones));
      if (maxSelfDepth > Film.FILM_SELF) break;
      poses.push(result.value.pose);
      const solvedElbow = result.value.bones[elbow]?.worldPosition;
      if (solvedElbow) elbows.push(Rigid.preparePoint(actor.root)(solvedElbow));
    }
    if (!poses.length || poses.length !== frames.length) continue;
    if (poses.length >= 3) {
      maxSelfDepth =
        Math.max(maxSelfDepth, carryInteriorDepth(poses[poses.length - 2]!, poses[poses.length - 1]!));
      if (maxSelfDepth > Film.FILM_SELF) continue;
    }
    if (transitionChecks?.length && selfPairs && rig.resolve) {
      const armSet = new Set<Bone>([
        `${side}UpperArm`,
        `${side}LowerArm`,
        `${side}Hand`,
      ]);
      const solvedMap = new Map(poses[0]!.joints.map((j) => [j.bone, j]));
      for (const { basePose, restPose, u } of transitionChecks) {
        const restMap = new Map(restPose.joints.map((j) => [j.bone, j]));
        const joints = basePose.joints.filter((j) => !armSet.has(j.bone));
        for (const bone of armSet) {
          const ja = solvedMap.get(bone);
          const jb = restMap.get(bone);
          const af = ja?.flexion ??
            0, aa = ja?.abduction ??
            0, at = ja?.twist ??
            0;
          const bf = jb?.flexion ??
            0, ba = jb?.abduction ??
            0, bt = jb?.twist ??
            0;
          joints.push({
            bone,
            flexion: af + (bf - af) * u,
            abduction: aa + (ba - aa) * u,
            twist: at + (bt - at) * u,
          });
        }
        maxSelfDepth =
          Math.max(maxSelfDepth, selfDepthOf(rig.resolve({ ...basePose, joints })));
        if (maxSelfDepth > Film.FILM_SELF) break;
      }
      if (maxSelfDepth > Film.FILM_SELF) continue;
    }
    if (lift && first && next && elbows.length >= 2) {
      const point = (time: number): Frame["position"] | undefined => {
        const { actor, pose } = sample(time);
        const middle = actor?.bones?.[elbow];
        if (!actor?.bones || !middle) return;
        const wrist = parent(Rigid.prepareCompose(pose)(local));
        const result = fit(
          actor.root,
          actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] },
          actor.bones,
          {
            point: wrist.position,
            rotation: wrist.rotation,
            reach: "exact",
            bend: Rigid.preparePoint(actor.root)(middle.worldPosition),
            contact: grip.position,
          },
          context.row.action,
        );
        const joint = result.success && result.value.bones[elbow];
        return joint
          ? Rigid.preparePoint(actor.root)(joint.worldPosition)
          : undefined;
      };
      const continuous = (
        a: number,
        b: number,
        from: Frame["position"],
        to: Frame["position"],
      ): boolean => {
        if (V.distance(from, to) <= elbowStepLimit) return true;
        const mid = a + (b - a) / 2;
        if (a < mid && mid < b) {
          // Representable midpoint exists.
        } else return false;
        const start = sample(a).pose;
        const end = sample(b).pose;
        const travel = V.distance(start.position, end.position) +
          V.length(local.position) * Q.angle(start.rotation, end.rotation);
        if (travel <= Film.FILM_REFINEMENT) return false;
        const between = point(mid);
        return !!between &&
          continuous(a, mid, from, between) &&
          continuous(mid, b, between, to);
      };
      let previous = first.time;
      let prior = elbows[0]!;
      let smooth = true;
      const peak = Math.sqrt(3) / 6;
      for (const u of [0.5 - peak, 0.5, 0.5 + peak, 1]) {
        const time = u === 1
          ? next.time
          : first.time + (next.time - first.time) * u;
        const joint = u === 1 ? elbows[1]! : point(time);
        if (!joint || !continuous(previous, time, prior, joint)) {
          smooth =
          false;
          break;
        }
        prior = joint;
        previous = time;
      }
      if (!smooth) continue;
    }
    if (!extras.length) {
      const admitted: Extract<SelectLiftGripResult, { readonly status: "admitted" }> = {
        status: "admitted",
        handle: local,
        poses,
      };
      if (maxSelfDepth <= clearanceLimit) return admitted;
      bestFilmClear ??= admitted;
      continue;
    }
    let fitsExtra = true;
    let stage0Spins: Map<object, number> | undefined;
    for (
      const [extraIdx, { time, place, actor, carrySocket, spin, opening }] of
      extras.entries()
    ) {
      const middle = actor?.bones?.[elbow];
      if (!actor?.bones || !middle)
        return {
          status: "missingEvidence",
          target: owner.id,
          reason: `The performer lacks posed arm bones at subsequent target ${extraIdx} (${time.toFixed(3)} s).`,
        };
      const basePose = actor.motion?.pose ??
        { skeleton: rig.skeleton.id, root: null, joints: [] };
      const bend = Rigid.preparePoint(actor.root)(middle.worldPosition);
      if (spin) {
        const bones = actor.bones;
        const chosen = solveContactSpin(spin.from, spin.to, spin.bias, (
          angle,
        ) => {
          let worst = 0;
          for (const frame of spin.poses(angle)) {
            const wrist = parent(Rigid.prepareCompose(frame)(local));
            worst = Math.max(worst, limbFitViolation(fit(actor.root, basePose, bones, {
              point: wrist.position, rotation: wrist.rotation, reach: "exact", bend, contact: grip.position,
            }, context.row.action)));
          }
          return worst;
        });
        if (chosen === undefined) {
          fitsExtra = false;
          break;
        }
        if (spin.stage) {
          stage0Spins ??= new Map();
          stage0Spins.set(spin.stage, chosen);
        }
        continue;
      }
      if (opening) {
        const bones = actor.bones;
        const midDeg = (opening.minDeg + opening.maxDeg) / 2;
        const chosen = solveContactSpin(opening.minDeg, opening.maxDeg, midDeg, (
          deg,
        ) => {
          let worst = 0;
          for (const frame of opening.posesAt(deg)) {
            const wrist = parent(Rigid.prepareCompose(frame)(local));
            worst = Math.max(worst, limbFitViolation(fit(actor.root, basePose, bones, {
              point: wrist.position, rotation: wrist.rotation, reach: "exact", bend, contact: grip.position,
            }, context.row.action)));
          }
          return worst;
        });
        if (chosen === undefined) {
          fitsExtra = false;
          break;
        }
        if (opening.stage) {
          stage0Spins ??= new Map();
          stage0Spins.set(opening.stage, chosen);
        }
        continue;
      }
      const wrist = parent(carrySocket ?? place(local));
      const extraRes = fit(
        actor.root,
        basePose,
        actor.bones,
        {
          point: wrist.position,
          rotation: wrist.rotation,
          reach: "exact",
          bend,
          contact: grip.position,
        },
        context.row.action,
      );
      if (!extraRes.success) {
        recordMiss(frames.length + extraIdx, time, extraRes);
        fitsExtra = false;
        break;
      }
    }
    if (fitsExtra) {
      const admitted: Extract<SelectLiftGripResult, { readonly status: "admitted" }> = {
        status: "admitted",
        handle: local,
        poses,
        ...(stage0Spins ? { solvedSpins: stage0Spins } : {}),
      };
      if (maxSelfDepth <= clearanceLimit) return admitted;
      bestFilmClear ??= admitted;
    }
  }
  if (bestFilmClear) return bestFilmClear;
  // Stage 1: Coupled G1 projected LM over declared attachment manifold,
  // bounded downstream spins/openings, and per-key elbow swivels.
  let manifold: CoupledGripManifold;
  if (opposed) {
    const idHandle: Frame = {
      position: { x: 0, y: 0, z: 0 },
      rotation: Q.identity(),
    };
    const baseWrap = handleWraps(side, idHandle)[0]!.rotation;
    manifold = { kind: "opposed", side, baseRotation: baseWrap };
  } else if (ball) {
    manifold =
      { kind: "ball", seedRotation: options[1]?.rotation ?? handle.rotation };
  } else if (diameter !== undefined) {
    manifold =
      { kind: "round", diameter, includeAxial: true, ...(maxAlong && maxAlong > 0 ? { maxAlong } : {}) };
  } else if (precisionRound) {
    manifold = { kind: "precisionRound" };
  } else {
    manifold = { kind: "half" };
  }
  const coupledKeys: ICoupledGripKey[] = [];
  for (const frame of frames) {
    if (!frame.actor) {
      return {
        status: "missingEvidence",
        target: owner.id,
        reason: `The performer lacks a base pose at lift key (${frame.time.toFixed(3)} s).`,
      };
    }
    coupledKeys.push({
      time: frame.time,
      actor: frame.actor,
      place: frame.place,
      carrySocket: frame.carrySocket,
    });
  }
  for (const extra of extras) {
    if (!extra.actor) {
      return {
        status: "missingEvidence",
        target: owner.id,
        reason: `The performer lacks a base pose at downstream target (${extra.time.toFixed(3)} s).`,
      };
    }
    coupledKeys.push({
      time: extra.time,
      actor: extra.actor,
      place: extra.place,
      carrySocket: extra.carrySocket,
      spin: extra.spin,
      opening: extra.opening,
    });
  }
  const coupled = solveCoupledGrip({
    rig,
    side,
    action: context.row.action,
    grip,
    handle,
    manifold,
    keys: coupledKeys,
    liftKeyCount: frames.length,
  });
  if (coupled.status === "admitted") {
    return {
      status: "admitted",
      handle: coupled.handle,
      poses: coupled.poses,
      ...(coupled.solvedSpins ? { solvedSpins: coupled.solvedSpins } : {}),
      ...(coupled.swivelDeg !== undefined ? { swivelDeg: coupled.swivelDeg } : {}),
      ...(coupled.endSwivelDeg !== undefined ? { endSwivelDeg: coupled.endSwivelDeg } : {}),
    };
  }
  if (coupled.status === "missingEvidence") return coupled;

  const witness = bestWitness ?? {
    keyIndex: 0,
    keyTime: frames[0]?.time ?? context.row.entry,
    positionErrorMetres: coupled.witness.positionMetres ?? Infinity,
    romExcessDegrees: coupled.witness.romExcessDegrees ?? Infinity,
  };
  return {
    status: "undecided",
    termination: coupled.termination,
    witness: coupled.witness,
    reason: coupled.reason,
    keyIndex: witness.keyIndex,
    keyTime: coupled.witness.filmSecond ?? witness.keyTime,
    positionErrorMetres: coupled.witness.positionMetres ?? witness.positionErrorMetres,
    romExcessDegrees: coupled.witness.romExcessDegrees ?? witness.romExcessDegrees,
    triedCandidates: options.length + coupled.triedCandidates,
  };
}
