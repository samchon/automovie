import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../../gltf/IGltfStructure";
import type { IDecodedGltfMaterials } from "../../gltf/material/IDecodedGltfMaterials";
import type { IExternalPrimitive } from "./IExternalPrimitive";

/** What an imported glTF or GLB file holds, whichever model shows it. */
export interface IExternalAsset {
  readonly structure: IGltfStructure;

  /** Nodes, turned into the axes of glTF where the file is an older VRM. */
  readonly nodes: readonly IAutoMovieGltfInspection.INode[];
  readonly skins: readonly IAutoMovieGltfInspection.ISkin[];
  readonly mappings: readonly IAutoMovieGltfInspection.IMapping[];

  /** Bytes of the images that were found, by the id that the materials use. */
  readonly images: ReadonlyMap<
    string,
    { readonly mimeType: string; readonly bytes: Uint8Array<ArrayBuffer> }
  >;

  /** Materials of the file with those that a primitive needs of its own. */
  readonly materials: IDecodedGltfMaterials;

  /** Primitives that a model has shown so far, by mesh and place in it. */
  readonly primitives: Map<string, IExternalPrimitive>;

  /** What the file breaks of the format, told for each model that shows it. */
  readonly findings: readonly IAutoMovieGltfInspection.IFinding[];
}
