import {
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClothCapsuleBounds } from "./IClothCapsuleBounds";
import { clothBounds } from "./clothBounds";

/** Bind the two end spheres whose convex hull is the displayed capsule. */
export function prepareClothCapsuleClearance(
  shape: IAutoMoviePhysicalShapeCapsule,
  linkAt: (root: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
): (
  root: IAutoMovieRigidTransform,
  positions: readonly number[],
) => IClothCapsuleBounds {
  const sphereBounds: ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalShapeBoundsFromFrame
  > = AutoMovieCorePhysics.preparePhysicalShapeBoundsFromFrame({
    kind: "sphere",
    id: shape.id,
    material: shape.material,
    transform: shape.transform,
    radius: shape.radius,
  });
  const a: IAutoMovieVector3 = { x: 0, y: -shape.halfLength, z: 0 };
  const b: IAutoMovieVector3 = { x: 0, y: shape.halfLength, z: 0 };
  return (root, positions): IClothCapsuleBounds => {
    const link: IAutoMovieRigidTransform = linkAt(root);
    const capsule: IAutoMovieRigidTransform =
      AutoMovieCoreRigidTransform.prepareCompose(link)(shape.transform);
    const point: (local: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieCoreRigidTransform.preparePoint(capsule);
    const from: IAutoMoviePhysicalShapeBounds.IResult = sphereBounds(
      point(a),
      capsule.rotation,
    );
    const to: IAutoMoviePhysicalShapeBounds.IResult = sphereBounds(
      point(b),
      capsule.rotation,
    );
    return {
      capsule: {
        min: {
          x: Math.min(from.min.x, to.min.x),
          y: Math.min(from.min.y, to.min.y),
          z: Math.min(from.min.z, to.min.z),
        },
        max: {
          x: Math.max(from.max.x, to.max.x),
          y: Math.max(from.max.y, to.max.y),
          z: Math.max(from.max.z, to.max.z),
        },
      },
      cloth: clothBounds(positions),
    };
  };
}
