import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IHumanStoredMesh } from "./IHumanStoredMesh";

/**
 * The model shares its skeleton and meshes with the skin, and its rig is stated
 * again from them. Parts reference the meshes in preparation order (body, eyes,
 * mouth). A load ran no stages.
 */
export interface IHumanStoredSkin extends Omit<
  IAutoMovieHumanPreparedSkin,
  | "coordinate"
  | "locate"
  | "instantiate"
  | "stages"
  | "model"
  | "bodyMesh"
  | "eyeMeshes"
  | "mouthMeshes"
> {
  bodyMesh: IHumanStoredMesh;
  eyeMeshes: (Omit<IAutoMovieHumanPreparedSkinEye, "mesh"> & {
    mesh: IHumanStoredMesh;
  })[];
  mouthMeshes: (Omit<IAutoMovieHumanPreparedSkinMouthPart, "mesh"> & {
    mesh: IHumanStoredMesh;
  })[];
  model: Omit<IAutoMovieModel, "skeleton" | "rig" | "parts"> & {
    parts: Omit<IAutoMovieModelPart, "geometry">[];
  };
}
