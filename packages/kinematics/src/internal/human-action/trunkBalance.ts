import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { capturePoint } from "../audit/capturePoint";
import type { IRig } from "../performance/retainedRigs";
import { enteredLimbPole } from "./enteredLimbPole";
import { prepareArmPath } from "./prepareArmPath";
import { prepareLimbFit } from "./prepareLimbFit";

interface ITrunkBalanceState {
  readonly angleDeg: number;
  readonly share: "hips" | "spine" | "rhythm";
  readonly shiftZ: number;
  readonly kneeDeg: number;
  readonly ankleDeg: number;
}

interface ITrunkBalanceResult {
  /** Worst capture-point distance outside the 2D foot support convex hull (0 = balanced). */
  readonly excess: number;
  /** Largest sagittal displacement from the mean footprint station, metres. */
  readonly spread: number;
}

/**
 * Rank trunk candidates by sampled capture-point excursion before arm fitting.
 *
 * The arm estimate preserves the measured centre's fraction along the
 * shoulder-to-wrist chord. The displayed motion audit uses the fitted arm.
 */
export function trunkBalance(
  rig: IRig,
  entered: readonly IAutoMovieJointPose[],
  bones: Bones,
  tRise: number,
  tFall: number,
  reachingArm?: { readonly side: AutoMovieHumanSide; readonly wrist: Vector; readonly rotation?: Frame["rotation"] },
) {
  const profile = rig.segments ?? rig.profile;
  const resolve = rig.resolve;
  const skeleton = rig.skeleton;
  if (!profile?.segments.length || !resolve || !skeleton || !(profile.mass > 0 && Number.isFinite(profile.mass)) ||
      !(tRise > 0 && tFall > 0 && Number.isFinite(tRise + tFall))) return undefined;
  const hip = bones[Index.leftUpperLeg]?.worldPosition;
  const shin = bones[Index.leftLowerLeg]?.worldPosition;
  const foot = bones[Index.leftFoot]?.worldPosition;
  if (!hip || !shin || !foot) return undefined;
  const thigh = hip.y - shin.y, calf = shin.y - foot.y, height = thigh + calf;
  if (!(thigh > 0 && calf > 0 && Number.isFinite(height))) return undefined;

  const soleNames = ["heelLeft", "ballLeft", "toeLeft", "heelRight", "ballRight", "toeRight"] as const;
  const solePoints: Vector[] = [];
  for (const name of soleNames) {
    const site = rig.sites.get(name);
    const carrier = site && bones[Index[site.bone]];
    if (site && carrier) solePoints.push(Rigid.preparePoint(Rigid.bone(carrier))(site.frame.position));
  }
  if (solePoints.length < 3) return undefined;
  const floorY = solePoints.reduce((min, pt) => Math.min(min, pt.y), Infinity);
  const flatPoints = solePoints.map((pt) => ({ x: pt.x, y: floorY, z: pt.z }));
  const hull = Geometry.prepareConvexHull2D()(flatPoints);
  const hullDistance = Geometry.preparePointHullDistance(hull);
  const centerZ = flatPoints.reduce((acc, pt) => acc + pt.z, 0) / flatPoints.length;

  const entry = new Map(entered.map((j) => [j.bone, j]));
  const rangeOf = (bone: Bone) => {
    const item = skeleton.bones.find((b) => b.bone === bone);
    return (item?.constraint ?? Rom[bone])?.flexion;
  };
  const spineRange = rangeOf("spine"), chestRange = rangeOf("chest");
  const spineEntry = entry.get("spine")?.flexion ?? 0;
  const chestEntry = entry.get("chest")?.flexion ?? 0;
  const turn = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const pivot: Vector = { x: 0, y: hip.y, z: hip.z };

  const armBones = reachingArm
    ? new Set<Bone>([`${reachingArm.side}UpperArm`, `${reachingArm.side}LowerArm`, `${reachingArm.side}Hand`])
    : undefined;
  const shoulderBone: Bone | undefined = reachingArm ? `${reachingArm.side}UpperArm` : undefined;
  const shoulder = shoulderBone && bones[Index[shoulderBone]]?.worldPosition;
  const hand = reachingArm && bones[Index[`${reachingArm.side}Hand`]]?.worldPosition;
  let armMass = 0;
  let armFraction = 0;
  if (shoulder && hand && armBones) {
    const chord = V.subtract(hand, shoulder);
    const length2 = V.dot(chord, chord);
    if (!(length2 > 0)) return undefined;
    for (const segment of profile.segments) {
      if (!armBones.has(segment.bone as Bone)) continue;
      const link = bones[Index[segment.bone as Bone]];
      if (!link) return undefined;
      const centroid = Rigid.preparePoint(Rigid.bone(link))(segment.centerOfMass);
      armFraction += segment.mass * V.dot(V.subtract(centroid, shoulder), chord);
      armMass += segment.mass;
    }
    if (armMass > 0) armFraction /= armMass * length2;
  } else if (reachingArm) return undefined;

  const baseJoints = entered.filter((j) =>
    j.bone !== "spine" && j.bone !== "chest" &&
    j.bone !== "leftUpperLeg" && j.bone !== "rightUpperLeg" &&
    j.bone !== "leftLowerLeg" && j.bone !== "rightLowerLeg" &&
    j.bone !== "leftFoot" && j.bone !== "rightFoot",
  );
  const spinePrior = entry.get("spine"), chestPrior = entry.get("chest");
  const segments = profile.segments.map((s) => ({
    index: Index[s.bone as Bone],
    mass: s.mass,
    com: s.centerOfMass,
    isArm: armBones ? armBones.has(s.bone as Bone) : false,
  }));
  const invMass = 1 / profile.mass;
  const fit = reachingArm?.rotation && prepareLimbFit(rig, `${reachingArm.side}Arm`);

  function posture(state: ITrunkBalanceState, u: number) {
    const pitch = state.share === "spine" ? 0
      : state.share === "rhythm" && state.angleDeg > 0 ? 0.64 * state.angleDeg : state.angleDeg;
    const spineDelta = (state.angleDeg - pitch) * u;
    let spineVal = spineEntry, chestVal = chestEntry;
    if (spineDelta !== 0 && spineRange && chestRange) {
      const total = spineEntry + chestEntry + spineDelta;
      spineVal = Math.max(spineRange.min, total - chestRange.max,
        Math.min(spineRange.max, total - chestRange.min, spineEntry + (28 / 36) * spineDelta));
      chestVal = total - spineVal;
    }
    const z = state.shiftZ * u;
    const h = Math.sqrt(Math.max(0, (height - z) * (height + z)));
    const tilt = state.shiftZ ? Math.asin(Math.max(-1, Math.min(1, z / height))) / Q.DEG2RAD : 0;
    const t = (state.kneeDeg - state.ankleDeg) * Q.DEG2RAD;
    const s = state.ankleDeg * Q.DEG2RAD;
    const dy = state.shiftZ ? h - height : thigh * (Math.cos(t * u) - 1) + calf * (Math.cos(s * u) - 1);
    const dz = state.shiftZ ? z : calf * Math.sin(s * u) - thigh * Math.sin(t * u);
    const rotation = turn(pitch * u);
    const tilted = Q.rotateVector(rotation, pivot);
    const frame: Frame = { position: V.add(V.subtract(pivot, tilted), { x: 0, y: dy, z: dz }), rotation };
    const joints: IAutoMovieJointPose[] = [
      ...baseJoints,
      { bone: "spine", flexion: spineVal, abduction: spinePrior?.abduction ?? 0, twist: spinePrior?.twist ?? 0 },
      { bone: "chest", flexion: chestVal, abduction: chestPrior?.abduction ?? 0, twist: chestPrior?.twist ?? 0 },
      { bone: "leftUpperLeg", flexion: (pitch + state.kneeDeg - state.ankleDeg) * u - tilt, abduction: 0, twist: 0 },
      { bone: "rightUpperLeg", flexion: (pitch + state.kneeDeg - state.ankleDeg) * u - tilt, abduction: 0, twist: 0 },
      { bone: "leftLowerLeg", flexion: state.kneeDeg * u, abduction: 0, twist: 0 },
      { bone: "rightLowerLeg", flexion: state.kneeDeg * u, abduction: 0, twist: 0 },
      { bone: "leftFoot", flexion: state.ankleDeg * u + tilt, abduction: 0, twist: 0 },
      { bone: "rightFoot", flexion: state.ankleDeg * u + tilt, abduction: 0, twist: 0 },
    ];
    return { frame, pose: { skeleton: skeleton!.id, root: null, joints } };
  }

  function comAt(state: ITrunkBalanceState, u: number, path?: ReturnType<typeof prepareArmPath>, t = 1): Vector | undefined {
    const { frame, pose } = posture(state, u);
    const resolved = path ? path(t, pose, frame).bones : resolve!(pose);
    const toWorld = Rigid.prepareCompose(frame);
    let sx = 0, sy = 0, sz = 0;
    let armX = 0, armY = 0, armZ = 0;
    for (const seg of segments) {
      const bone = resolved[seg.index];
      if (!bone) return undefined;
      const worldFrame = toWorld(Rigid.bone(bone));
      const pt = Rigid.preparePoint(worldFrame)(seg.com);
      if (!path && seg.isArm) {
        armX += pt.x * seg.mass;
        armY += pt.y * seg.mass;
        armZ += pt.z * seg.mass;
      } else {
        sx += pt.x * seg.mass;
        sy += pt.y * seg.mass;
        sz += pt.z * seg.mass;
      }
    }
    if (!path && reachingArm && shoulderBone && armMass > 0) {
      const shBone = resolved[Index[shoulderBone]];
      if (shBone) {
        const shWorld = Rigid.preparePoint(frame)(shBone.worldPosition);
        const hangCom = { x: armX / armMass, y: armY / armMass, z: armZ / armMass };
        const reachedCom = V.prepareLerp(shWorld, reachingArm.wrist)(armFraction);
        const armCom = V.prepareLerp(hangCom, reachedCom)(u);
        sx += armCom.x * armMass;
        sy += armCom.y * armMass;
        sz += armCom.z * armMass;
      } else {
        sx += armX; sy += armY; sz += armZ;
      }
    }
    return { x: sx * invMass, y: sy * invMass, z: sz * invMass };
  }

  const { share, rate } = Sampling.prepareMinimumJerk();
  // The two acceleration extrema solve 6t² - 6t + 1 = 0. Include
  // maximum speed. Central differences balance O(h²) against O(eps/h).
  const offset = Math.sqrt(3) / 6;
  const stations = [0, 0.5 - offset, 0.5, 0.5 + offset, 1];
  const probes = stations.slice(1).flatMap((t, i) => [(stations[i]! + t) / 2, t])
    .filter((t) => t < 1).map((t) => ({ t, u: share(t), du: rate(t) }));
  const eps = Math.cbrt(Number.EPSILON);

  return function evaluate(state: ITrunkBalanceState): ITrunkBalanceResult {
    let excess = 0;
    let spread = 0;
    const check = (com: Vector, vel: Vector) => {
      const len = com.y - floorY;
      if (!(len > 0)) { excess = Infinity; return; }
      const cp = capturePoint(com, vel, len);
      if (!cp) { excess = Infinity; return; }
      const out = hullDistance({ x: cp.x, y: floorY, z: cp.z });
      if (out > excess) excess = out;
      const dist = Math.abs(cp.z - centerZ);
      if (dist > spread) spread = dist;
    };
    let path: ReturnType<typeof prepareArmPath> | undefined;
    if (fit && reachingArm?.rotation) {
      const { frame, pose } = posture(state, 1);
      const posed = resolve!(pose);
      const bend = enteredLimbPole({ root: frame, bones: posed }, `${reachingArm.side}Arm`);
      if (!bend) return { excess: Infinity, spread: Infinity };
      const result = fit(frame, pose, posed, { point: reachingArm.wrist, rotation: reachingArm.rotation,
        bend, reach: "exact" }, "trunk");
      if (!result.success) return { excess: Infinity, spread: Infinity };
      path = prepareArmPath(reachingArm.side, resolve!, 0, 1, pose, result.value.pose);
    }
    const c1 = comAt(state, 1, path);
    if (!c1) return { excess: Infinity, spread: Infinity };
    check(c1, { x: 0, y: 0, z: 0 });
    for (const { t, u, du } of probes) {
      const c = comAt(state, u, path, t);
      const cLo = comAt(state, u - eps, path, t - eps / du);
      const cHi = comAt(state, u + eps, path, t + eps / du);
      if (!c || !cLo || !cHi) return { excess: Infinity, spread: Infinity };
      const step = Math.min(1, u + eps) - Math.max(0, u - eps);
      const dcdu = V.scale(V.subtract(cHi, cLo), 1 / step);
      check(c, V.scale(dcdu, du / tRise));
      check(c, V.scale(dcdu, -du / tFall));
    }
    return { excess, spread };
  };
}
