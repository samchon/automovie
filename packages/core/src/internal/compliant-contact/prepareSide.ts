import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieCorePhysics,
} from "../../physics/dynamics/AutoMovieCorePhysics";
import type {
  AutoMovieCorePhysicsContactTypes,
} from "../../physics/contact/AutoMovieCorePhysicsContactTypes";
import {
  readPhysicalShapeContactManifold,
} from "../physical-shape-manifold/readPhysicalShapeContactManifold";
import { scale, subtract } from "../vectors/vector3";
import type {
  PhysicalContactFeatureAtBand,
} from "./PhysicalContactFeatureAtBand";
import { prepareLocal } from "./prepareLocal";

export function prepareSide(
  featureA: PhysicalContactFeatureAtBand,
  featureB: PhysicalContactFeatureAtBand,
): (
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
  band: number,
  separation: number,
  fallback: AutoMovieCorePhysicsContactTypes.IPoint[],
) => AutoMovieCorePhysics.IPhysicalSeparationSide {
  return (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
    normal: IAutoMovieVector3,
    band: number,
    separation: number,
    fallback: AutoMovieCorePhysicsContactTypes.IPoint[],
  ): AutoMovieCorePhysics.IPhysicalSeparationSide => {
    const pointsA: readonly IAutoMovieVector3[] = featureA(poseA, normal, band);
    const pointsB: readonly IAutoMovieVector3[] = featureB(
      poseB,
      scale(normal, -1),
      band,
    );
    const patch: AutoMovieCorePhysicsContactTypes.IPoint[] =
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
          point: AutoMovieCorePhysicsContactTypes.IPoint,
        ): AutoMovieCorePhysics.IPhysicalSeparationWitness => ({
          localA: localA(point.pointA),
          localB: localB(point.pointB),
          difference: subtract(point.pointB, point.pointA),
        }),
      ),
    };
  };
}
