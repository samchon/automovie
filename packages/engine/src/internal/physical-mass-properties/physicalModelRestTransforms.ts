import type {
  IAutoMovieBone,
  IAutoMovieModel,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPhysicalRestBone } from "./IPhysicalRestBone";
import { add } from "../vectors/vector3";
import { multiply } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";

export function physicalModelRestTransforms(
  model: IAutoMovieModel,
): IPhysicalRestBone[] {
  /*
   * Neutral bone transforms in the model frame, using the same unscaled rest FK
   * as pose resolution.
   */
  const rests: IPhysicalRestBone[] = [];
  if (!model.skeleton) return rests;
  const pending: typeof model.skeleton.bones = [...model.skeleton.bones];
  if (
    pending.some((bone: (typeof pending)[number], index: number): boolean =>
      pending
        .slice(0, index)
        .some((earlier): boolean => earlier.bone === bone.bone),
    ) ||
    pending.filter(
      (bone: (typeof pending)[number]): boolean => bone.parent === null,
    ).length !== 1
  )
    throw new Error("Physical model requires unique bones and one root");
  while (pending.length) {
    const index: number = pending.findIndex(
      (bone: IAutoMovieBone): boolean =>
        bone.parent === null ||
        rests.some((rest): boolean => rest.bone === bone.parent),
    );
    if (index < 0)
      throw new Error("Physical model skeleton is disconnected or cyclic");
    const bone: (typeof pending)[number] = pending.splice(index, 1)[0]!;
    const parent: IAutoMovieRigidTransform =
      bone.parent === null
        ? {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          }
        : rests.find((rest): boolean => rest.bone === bone.parent)!.neutral;
    rests.push({
      bone: bone.bone,
      parent: bone.parent,
      neutral: {
        position: add(
          parent.position,
          rotateVector(
            parent.rotation,
            bone.rest.translation,
          ),
        ),
        rotation: multiply(
          parent.rotation,
          bone.rest.rotation,
        ),
      },
    });
  }
  return rests;
}
