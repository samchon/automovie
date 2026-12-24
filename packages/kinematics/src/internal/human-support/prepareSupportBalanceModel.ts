import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import type { IRig } from "../performance/retainedRigs";

/**
 * Bind a rig's segment mass model once onto Physics' unified balance service
 * so stance fitting, bearings, seating, trunk balance and floor descent share
 * one centre-of-mass enclosure, support-hull margin and capture-point law.
 */
export function prepareSupportBalanceModel(rig: IRig) {
  const profile = rig.segments ?? rig.profile;
  if (!profile?.segments.length) return undefined;
  let totalMass: number = 0;
  const segments: {
    readonly bone: Bone;
    readonly mass: number;
    readonly point: Vector;
    readonly inertia: Vector;
    readonly axes: Frame["rotation"];
  }[] = [];
  for (const segment of profile.segments) {
    if (!Object.hasOwn(Index, segment.bone)) return undefined;
    if (segment.mass < 0) return undefined;
    totalMass += segment.mass;
    segments.push({
      bone: segment.bone as Bone,
      mass: segment.mass,
      point: segment.centerOfMass,
      inertia: segment.inertia,
      axes: segment.inertiaRotation,
    });
  }
  if (totalMass <= 0) return undefined;
  const model: Balance.IPreparedMassModel = Balance.prepareMassModel({
    mass: totalMass,
    segments,
  });
  const jacobianSegments = segments.map((s) => ({
    bone: s.bone,
    mass: s.mass,
    localCenter: s.point,
  }));

  return {
    model,
    totalMass,
    jacobianSegments,
    enclosure(
      root: Frame,
      bones: Bones,
    ): Balance.ICenterOfMassEnclosure | undefined {
      const result: Balance.ICenterOfMassEnclosureResult =
        Balance.resolveCenterOfMassEnclosure(model, bones, root);
      return result.success ? result.value : undefined;
    },
    evaluate(
      root: Frame,
      bones: Bones,
      supportPoints: readonly Vector[],
      tolerance: number = Film.FILM_REFINEMENT,
    ):
      | (Balance.ISupportMarginEvaluation & {
          readonly com: Balance.ICenterOfMassEnclosure;
        })
      | undefined {
      const com = Balance.resolveCenterOfMassEnclosure(model, bones, root);
      if (!com.success) return undefined;
      const evaluation: Balance.ISupportMarginEvaluation =
        Balance.evaluateSupportMargin(com.value, supportPoints, tolerance);
      return { ...evaluation, com: com.value };
    },
    capturePoint(
      center: Vector,
      velocity: Vector,
      floor: number,
    ): Vector | undefined {
      const result: Balance.ICapturePointResult = Balance.resolveCapturePoint({
        center,
        velocity,
        floor,
      });
      return result.success ? result.value.capturePoint : undefined;
    },
  };
}
