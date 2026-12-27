import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IHumanStoredSkinCorrectives } from "./IHumanStoredSkinCorrectives";
import type { IHumanStoredSkinRows } from "./IHumanStoredSkinRows";

/** One mesh of a stored skin, without what a reader can fill in again. */
export interface IHumanStoredMesh extends Omit<
  IAutoMovieMesh,
  "skin" | "physicalVertices"
> {
  /** Its binding with sparse rows, and its folds with the moved vertices as bits. */
  skin:
    | (Omit<IAutoMovieMeshSkin, "boneIndices" | "weights" | "correctives"> &
        IHumanStoredSkinRows & {
          correctives?: IHumanStoredSkinCorrectives;
        })
    | null;

  /** Its seams, where -1 in `vertices` stands for `null`. */
  physicalVertices?: Pick<IAutoMovieMeshPhysicalVertices, "sources"> & {
    vertices: Int32Array | Float64Array;
  };
}
