import type {
  IAutoMovieMesh,
  IAutoMovieMeshPartSkin,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSkinMesh } from "./IModelSkinMesh";

/** A published part a skin follows, at rest in the model. */
export interface IModelSkinJoint {
  /** The published id. */
  readonly id: string;

  /** Its frame. */
  readonly frame: IAutoMovieRigidTransform;
}

/**
 * Bind a written skin to the parts its vertices follow, four places to a
 * vertex, as glTF 2.0 stores `JOINTS_0` and `WEIGHTS_0`.
 *
 * @param find Reads a followed part by its declared name.
 */
export function bindModelSkin(
  { positions, normals, indices, influences }: IModelSkinMesh,
  find: (part: string) => IModelSkinJoint,
): IAutoMovieMesh {
  const places: Map<string, number> = new Map();
  const joints: IModelSkinJoint[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (const row of influences)
    for (let k: number = 0; k < 4; ++k) {
      const influence = row[k];
      let place: number = 0;
      if (influence !== undefined) {
        const known: number | undefined = places.get(influence.part);
        if (known !== undefined) place = known;
        else {
          const joint: IModelSkinJoint = find(influence.part);
          const same: number = joints.findIndex(
            ({ id }): boolean => id === joint.id,
          );
          place = same === -1 ? joints.push(joint) - 1 : same;
          places.set(influence.part, place);
        }
      }
      boneIndices.push(place);
      weights.push(influence?.weight ?? 0);
    }
  const partSkin: IAutoMovieMeshPartSkin = {
    joints: joints.map(({ id }): string => id),
    binds: joints.map(({ frame }) => ({
      translation: frame.position,
      rotation: frame.rotation,
      scale: { x: 1, y: 1, z: 1 },
    })),
    boneIndices,
    weights,
  };
  return { positions, normals, uvs: null, indices, skin: null, partSkin };
}
