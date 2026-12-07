import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysicsContactTypes,
} from "../../physics/AutoMovieEnginePhysicsContactTypes";
import { scale } from "../vectors/vector3";
import {
  preparePhysicalShapeContactFeature,
} from "./preparePhysicalShapeContactFeature";
import {
  readPhysicalShapeContactManifold,
} from "./readPhysicalShapeContactManifold";

export function preparePhysicalShapeContactManifold(
  shapeA: IAutoMoviePhysicalShape,
  shapeB: IAutoMoviePhysicalShape,
  band: number,
): (
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
) => AutoMovieEnginePhysicsContactTypes.IPoint[] {
  const featureA = preparePhysicalShapeContactFeature(shapeA, band);
  const featureB = preparePhysicalShapeContactFeature(shapeB, band);
  return (poseA, poseB, normal) =>
    readPhysicalShapeContactManifold(
      band,
      featureA(poseA, normal),
      featureB(poseB, scale(normal, -1)),
      normal,
    );
}
