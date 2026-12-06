import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysics,
} from "../../physics/AutoMovieEnginePhysics";
import type {
  AutoMovieEnginePhysicsContactTypes,
} from "../../physics/AutoMovieEnginePhysicsContactTypes";
import {
  readPhysicalShapeContactManifold,
} from "../physical-shape-manifold/readPhysicalShapeContactManifold";
import type {
  PhysicalContactFeatureAtBand,
} from "./PhysicalContactFeatureAtBand";
import { prepareLocal } from "./prepareLocal";
import { scale, subtract } from "../vectors/vector3";

export function prepareSide(
  featureA: PhysicalContactFeatureAtBand,
  featureB: PhysicalContactFeatureAtBand,
): (
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
  band: number,
  separation: number,
  fallback: AutoMovieEnginePhysicsContactTypes.IPoint[],
) => AutoMovieEnginePhysics.IPhysicalSeparationSide {
  return (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
    normal: IAutoMovieVector3,
    band: number,
    separation: number,
    fallback: AutoMovieEnginePhysicsContactTypes.IPoint[],
  ): AutoMovieEnginePhysics.IPhysicalSeparationSide => {
    const pointsA: readonly IAutoMovieVector3[] = featureA(poseA, normal, band);
    const pointsB: readonly IAutoMovieVector3[] = featureB(
      poseB,
      scale(normal, -1),
      band,
    );
    const patch: AutoMovieEnginePhysicsContactTypes.IPoint[] =
      pointsA.length > 0 && pointsB.length > 0
        ? readPhysicalShapeContactManifold(band, pointsA, pointsB, normal)
        : [];
    const localA: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareLocal(poseA);
    const localB: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareLocal(poseB);
    return {
      normal,
      separation,
      witnesses: (patch.length ? patch : fallback).map(
        (
          point: AutoMovieEnginePhysicsContactTypes.IPoint,
        ): AutoMovieEnginePhysics.IPhysicalSeparationWitness => ({
          localA: localA(point.pointA),
          localB: localB(point.pointB),
          difference: subtract(point.pointB, point.pointA),
        }),
      ),
    };
  };
}
