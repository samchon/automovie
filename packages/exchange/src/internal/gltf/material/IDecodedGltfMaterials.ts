import type { IAutoMovieMaterial } from "@automovie/interface";

import type { IBakedUvTransform } from "./IBakedUvTransform";

/** Decoded glTF materials with any sheared texture transforms awaiting UV baking. */
export interface IDecodedGltfMaterials {
  readonly materials: Map<string, IAutoMovieMaterial>;
  readonly bakedUvTransforms: Map<string, Map<string, IBakedUvTransform>>;
}
