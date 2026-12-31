import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IHumanStoredMesh } from "./IHumanStoredMesh";
import type { storeHumanSurfaceNet } from "./storeHumanSurfaceNet";

/**
 * The model shares its meshes with the skin. Parts reference them in preparation
 * order (body, eyes, mouth). A load ran no stages.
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
  surfacePaths?: ReturnType<typeof storeHumanSurfaceNet>;
  bodyMesh: IHumanStoredMesh;
  eyeMeshes: (Omit<IAutoMovieHumanPreparedSkinEye, "mesh"> & {
    mesh: IHumanStoredMesh;
  })[];
  mouthMeshes: (Omit<IAutoMovieHumanPreparedSkinMouthPart, "mesh"> & {
    mesh: IHumanStoredMesh;
  })[];
  model: Omit<IAutoMovieModel, "parts"> & {
    parts: Omit<IAutoMovieModelPart, "geometry">[];
  };
}
