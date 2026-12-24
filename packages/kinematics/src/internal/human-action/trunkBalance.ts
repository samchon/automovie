import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import { prepareSupportBalanceModel } from "../human-support/prepareSupportBalanceModel";
import type { IRig } from "../performance/retainedRigs";
import type { ITrunkBalanceState } from "./ITrunkBalanceState";
import { enteredLimbPole } from "./enteredLimbPole";
import { legSegmentLengths } from "./legSegmentLengths";
import { lumbopelvicRhythm } from "./lumbopelvicRhythm";
import { prepareArmPath } from "./prepareArmPath";
import { prepareLimbFit } from "./prepareLimbFit";
import { prepareTrunkPosture } from "./prepareTrunkPosture";

/**
 * Rank trunk candidates by sampled capture-point excursion using Physics'
 * unified balance service.
 *
 * Fit an oriented wrist when available. Otherwise preserve the measured
 * centre's fraction along the shoulder-to-wrist chord.
 */
export function trunkBalance(
  rig: IRig,
  entered: readonly IAutoMovieJointPose[],
  bones: Bones,
  tRise: number,
  tFall: number,
  reachingArm?: { readonly side: AutoMovieHumanSide; readonly wrist: Vector; readonly rotation?: Frame["rotation"] },
) {
  const balance = prepareSupportBalanceModel(rig);
  const resolve = rig.resolve;
  const skeleton = rig.skeleton;
  if (!balance || !resolve || !skeleton || tRise <= 0 || tFall <= 0)
    return undefined;
  const posture = prepareTrunkPosture(rig, entered, bones);
  const legs = legSegmentLengths(bones, "left");
  if (!posture || !legs) return undefined;

  const soleNames = [
    "heelLeft",
    "ballLeft",
    "toeLeft",
    "heelRight",
    "ballRight",
    "toeRight",
  ] as const;
  const solePoints: Vector[] = [];
  for (const name of soleNames) {
    const site = rig.sites.get(name);
    const carrier = site && bones[Index[site.bone]];
    if (site && carrier)
      solePoints.push(Rigid.preparePoint(Rigid.bone(carrier))(site.frame.position));
  }
  if (solePoints.length < 3) return undefined;
  const floorY = solePoints.reduce((min, pt) => Math.min(min, pt.y), Infinity);
  const flatPoints = solePoints.map((pt) => ({ x: pt.x, y: floorY, z: pt.z }));
  const hull = Geometry.prepareConvexHull2D()(flatPoints);
  const centerZ = (Math.min(...flatPoints.map((p) => p.z)) +
    Math.max(...flatPoints.map((
    p,
  ) => p.z))) /
    2;

  const armBones = reachingArm
    ? new Set<Bone>([
        `${reachingArm.side}UpperArm`,
        `${reachingArm.side}LowerArm`,
        `${reachingArm.side}Hand`,
      ])
    : undefined;
  const shoulderBone: Bone | undefined = reachingArm
    ? `${reachingArm.side}UpperArm`
    : undefined;
  const shoulder = shoulderBone && bones[Index[shoulderBone]]?.worldPosition;
  const hand = reachingArm &&
    bones[Index[`${reachingArm.side}Hand`]]?.worldPosition;
  let armMass = 0;
  let armFraction = 0;
  const armSegments = armBones
    ? balance.model.model.segments.filter((seg) => armBones.has(seg.bone))
    : [];
  if (shoulder && hand && armBones) {
    const chord = V.subtract(hand, shoulder);
    const length2 = V.dot(chord, chord);
    if (length2 <= 0) return undefined;
    for (const segment of armSegments) {
      const link = bones[Index[segment.bone]];
      if (!link) return undefined;
      const centroid = Rigid.preparePoint(Rigid.bone(link))(segment.point);
      armFraction +=
        segment.mass * V.dot(V.subtract(centroid, shoulder), chord);
      armMass += segment.mass;
    }
    if (armMass > 0) armFraction /= armMass * length2;
  } else if (reachingArm) return undefined;

  const invMass = 1 / balance.totalMass;
  const fit = reachingArm?.rotation &&
    prepareLimbFit(rig, `${reachingArm.side}Arm`);

  function comAt(
    state: ITrunkBalanceState,
    u: number,
    path?: ReturnType<typeof prepareArmPath>,
    t = 1,
  ): Vector | undefined {
    const sample = posture!(state, u);
    if (!sample) return undefined;
    const { frame, pose } = sample;
    const resolved = path ? path(t, pose, frame).bones : resolve!(pose);
    const full = balance!.enclosure(frame, resolved);
    if (!full) return undefined;
    if (path || !reachingArm || !shoulderBone || armMass <= 0)
      return full.center;
    const shBone = resolved[Index[shoulderBone]];
    if (!shBone) return full.center;
    const toWorld = Rigid.prepareCompose(frame);
    let armX = 0;
    let armY = 0;
    let armZ = 0;
    for (const seg of armSegments) {
      const bone = resolved[Index[seg.bone]];
      if (!bone) return undefined;
      const pt = Rigid.preparePoint(toWorld(Rigid.bone(bone)))(seg.point);
      armX += pt.x * seg.mass;
      armY += pt.y * seg.mass;
      armZ += pt.z * seg.mass;
    }
    const hangCom = { x: armX / armMass, y: armY / armMass, z: armZ / armMass };
    const shWorld = Rigid.preparePoint(frame)(shBone.worldPosition);
    const reachedCom = V.prepareLerp(shWorld, reachingArm.wrist)(armFraction);
    const armCom = V.prepareLerp(hangCom, reachedCom)(u);
    const shift = V.scale(V.subtract(armCom, hangCom), armMass * invMass);
    return V.add(full.center, shift);
  }

  const { share, rate } = Sampling.prepareMinimumJerk();
  // The two acceleration extrema solve 6t^2 - 6t + 1 = 0. Include
  // maximum speed. Central differences balance O(h^2) against O(eps/h).
  const offset = Math.sqrt(3) / 6;
  const stations = [0, 0.5 - offset, 0.5, 0.5 + offset, 1];
  const probes = stations
    .slice(1)
    .flatMap((t, i) => [(stations[i]! + t) / 2, t])
    .filter((t) => t < 1)
    .map((t) => ({ t, u: share(t), du: rate(t) }));
  const eps = Math.cbrt(Number.EPSILON);

  function evaluate(
    state: ITrunkBalanceState,
    c1: Vector,
    path: ReturnType<typeof prepareArmPath> | undefined,
    refine: boolean,
  ): ITrunkBalanceResult {
    let excess = 0;
    let spread = 0;
    const check = (com: Vector, vel: Vector) => {
      const cp = balance!.capturePoint(com, vel, floorY);
      if (!cp) {
        excess = Infinity;
        return;
      }
      const marginEval = Balance.evaluateSupportMargin(
        cp,
        hull,
        Film.FILM_REFINEMENT,
      );
      const out = marginEval.status === "supported"
        ? 0
        : Math.max(0, -marginEval.margin);
      if (out > excess) excess = out;
      const dist = Math.abs(cp.z - centerZ);
      if (dist > spread) spread = dist;
    };
    check(c1, { x: 0, y: 0, z: 0 });
    for (const { t, u, du } of refine ? detailed : probes) {
      const c = comAt(state, u, path, t);
      const cLo = comAt(state, u - eps, path, t - eps / du);
      const cHi = comAt(state, u + eps, path, t + eps / du);
      if (!c || !cLo || !cHi) return { excess: Infinity, spread: Infinity };
      const dcdu = V.scale(V.subtract(cHi, cLo), 1 / (2 * eps));
      check(c, V.scale(dcdu, du / tRise));
      check(c, V.scale(dcdu, -du / tFall));
    }
    return { excess, spread, bendDeg: state.bendDeg };
  }
  const detailed = stations
    .slice(1)
    .flatMap((t, i) => {
      const a = stations[i]!;
      return [a + (t - a) / 4, (a + t) / 2, t - (t - a) / 4, t];
    })
    .filter((t) => t < 1)
    .map((t) => ({ t, u: share(t), du: rate(t) }));
  const height = legs.total;
  return function score(
    state: ITrunkBalanceState,
    refine = false,
  ): ITrunkBalanceResult {
    // All intermediate ankle corrections share the same fitted wrist and peak centre.
    let path: ReturnType<typeof prepareArmPath> | undefined;
    if (fit && reachingArm?.rotation) {
      const sample = posture!(state, 1);
      if (!sample) return { excess: Infinity, spread: Infinity };
      const { frame, pose } = sample;
      const posed = resolve!(pose);
      const bend = enteredLimbPole(
        { root: frame, bones: posed },
        `${reachingArm.side}Arm`,
      );
      if (!bend) return { excess: Infinity, spread: Infinity };
      const result = fit(
        frame,
        pose,
        posed,
        {
          point: reachingArm.wrist,
          rotation: reachingArm.rotation,
          bend,
          reach: "exact",
        },
        "trunk",
      );
      if (!result.success) return { excess: Infinity, spread: Infinity };
      path =
        prepareArmPath(reachingArm.side, rig, 0, 1, pose, result.value.pose);
    }
    const c1 = comAt(state, 1, path);
    if (!c1) return { excess: Infinity, spread: Infinity };
    let best = evaluate(state, c1, path, refine);
    if (!refine || Geometry.overflowsBinary64(best.excess)) return best;
    // Bound the derivative of the quadratic correction by each joint's
    // minimum travel rate so the ankle and hip stay between their endpoints.
    const pitch = lumbopelvicRhythm.pelvisPitch(state.angleDeg, state.share);
    const limit = state.shiftZ
      ? Math.abs(state.shiftZ / height) / Q.DEG2RAD
      : Math.min(state.ankleDeg, pitch + state.kneeDeg - state.ankleDeg);
    for (let step = limit; step > Film.FILM_REFINEMENT_ANGLE; step /= 2) {
      const base = best.bendDeg ?? 0;
      for (const bendDeg of [base - step, base + step]) {
        if (Math.abs(bendDeg) > limit) continue;
        const next = evaluate({ ...state, bendDeg }, c1, path, true);
        if (
          next.excess < best.excess ||
          (next.excess === best.excess &&
          next.spread < best.spread)
        )
          best = next;
      }
    }
    return best;
  };
}

interface ITrunkBalanceResult {
  readonly bendDeg?: number;
  /** Worst capture-point distance outside the 2D foot support convex hull beyond tolerance (0 = balanced). */
  readonly excess: number;
  /** Largest sagittal displacement from the mean footprint station, metres. */
  readonly spread: number;
}
