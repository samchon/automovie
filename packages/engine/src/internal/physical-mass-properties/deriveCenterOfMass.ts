import type {
  IAutoMovieModel,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY } from "./IDENTITY";
import type { IPhysicalRestBone } from "./IPhysicalRestBone";
import { applyTransform } from "./applyTransform";
import { physicalModelRestTransforms } from "./physicalModelRestTransforms";
import { primitiveCentroid } from "./primitiveCentroid";
import { primitiveVolume } from "./primitiveVolume";
import { scaleVolume } from "./scaleVolume";
import { add } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";

export function deriveCenterOfMass(
  model: IAutoMovieModel,
): IAutoMovieVector3 | null {
  /*
   * Volume-weighted center of mass of a model's primitive geometry, in the
   * model's local frame: the fallback the engine uses when
   * IAutoMovieBody.centerOfMass is left `null`.
   *
   * Uniform density is assumed: each primitive part contributes its analytic
   * solid volume (scaled by its part transform) at its transformed centroid.
   * Attached parts are carried by their bone's neutral model-frame transform.
   * Skeleton rest scale is omitted consistently with the engine's pose FK. Mesh
   * parts and zero-volume primitives (a plane, or a non-positive scale)
   * contribute nothing. Returns `null` when the model has no primitive volume to
   * weigh (a mesh-only or all-degenerate model), which is the caller's signal
   * that `centerOfMass` must be declared explicitly.
   */
  let total: number = 0;
  let weighted: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const bones: readonly IPhysicalRestBone[] =
    physicalModelRestTransforms(model);
  for (const part of model.parts) {
    if (part.geometry.type !== "primitive") continue;
    const transform: IAutoMovieTransform = part.transform ?? IDENTITY;
    const volume: number =
      primitiveVolume(part.geometry.shape) * scaleVolume(transform);
    if (volume <= 0) continue;
    let centroid: IAutoMovieVector3 = applyTransform(
      transform,
      primitiveCentroid(part.geometry.shape),
    );
    if (part.attachedBone !== null && part.attachedBone !== undefined) {
      const bone: IAutoMovieRigidTransform | undefined = bones.find(
        (rest: IPhysicalRestBone): boolean => rest.bone === part.attachedBone,
      )?.neutral;
      if (!bone)
        throw new Error(
          `Center of mass references missing bone ${part.attachedBone}`,
        );
      centroid = add(
        bone.position,
        rotateVector(bone.rotation, centroid),
      );
    }
    weighted = add(
      weighted,
      scale(centroid, volume),
    );
    total += volume;
  }
  return total > 0 ? scale(weighted, 1 / total) : null;
}
