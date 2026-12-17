import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IHumanStoredSkinCorrectives } from "./IHumanStoredSkinCorrectives";
import type { IHumanStoredSkinRows } from "./IHumanStoredSkinRows";

/**
 * The model shares its skeleton and meshes with the skin. Parts reference
 * the meshes in preparation order (body, eyes, mouth). A load ran no stages.
 */
export interface IHumanStoredSkin extends Omit<
  IAutoMovieHumanPreparedSkin,
  "coordinate" | "locate" | "instantiate" | "stages" | "model" | "bodyMesh"
> {
  bodyMesh: Omit<IAutoMovieMesh, "skin"> & {
    skin:
      | (Omit<IAutoMovieMeshSkin, "boneIndices" | "weights" | "correctives"> &
          IHumanStoredSkinRows & {
            correctives?: IHumanStoredSkinCorrectives;
          })
      | null;
  };
  model: Omit<IAutoMovieModel, "skeleton" | "parts"> & {
    parts: Omit<IAutoMovieModelPart, "geometry">[];
  };
}
