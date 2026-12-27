import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../../gltf/IGltfStructure";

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

  /** What the file breaks of the format, told for each model that shows it. */
  readonly findings: readonly IAutoMovieGltfInspection.IFinding[];
}
