import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanBone } from "./IHumanBone";

/**
 * Place the bones of a person at rest, before their rig is stated.
 *
 * @param bones Each after its parent.
 */
export function placeHumanBones(
  bones: readonly Pick<IHumanBone, "bone" | "parent" | "rest">[],
): readonly IAutoMovieResolvedBone[] {
  const placed: Map<string, IAutoMovieRigidTransform> = new Map();
  return bones.map(({ bone, parent, rest }): IAutoMovieResolvedBone => {
    const own: IAutoMovieRigidTransform = { position: rest.translation, rotation: rest.rotation };
    const world: IAutoMovieRigidTransform =
      parent === null ? own : AutoMovieGeometryRigidTransform.prepareCompose(placed.get(parent)!)(own);
    placed.set(bone, world);
    return {
      bone,
      parent,
      localRotation: rest.rotation,
      worldPosition: world.position,
      worldRotation: world.rotation,
    };
  });
}
