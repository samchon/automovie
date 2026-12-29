import type { IAutoMovieExternalModelResource } from "@automovie/interface";

import type { IAccessorSource } from "./accessor/IAccessorSource";
import type { IParsedContainer } from "./container/IParsedContainer";

/**
 * A glTF document whose lists hold records and whose links resolve.
 *
 * Parts that broke the format are mended or left out, so a reader need not look for
 * them again.
 */
export interface IGltfStructure {
  format: IParsedContainer["format"];
  /** The root, whose `extensions` hold records alone. */
  document: Record<string, unknown>;
  /** Nodes, whose `mesh` and `skin` resolve where they are present. */
  nodes: unknown[];
  /** Meshes, with `null` in place of a primitive that shows nothing. */
  meshes: unknown[];
  /** Skins, with -1 in place of a joint that is no node. */
  skins: unknown[];
  animations: unknown[];
  /** Each node's parent index, an acyclic forest. */
  parentByIndex: readonly (number | undefined)[];
  /** Declared extension names, distinct and in code-unit order. */
  extensions: string[];
  /** Sidecar files, distinct and in code-unit order of their URIs. */
  resources: IAutoMovieExternalModelResource[];
  source: IAccessorSource;
  /** Admitted URI image bytes by `images` index (`null` for `bufferView` or missing entries). */
  imageBytes?: readonly (Uint8Array | null)[];
}
