import type { IAutoMovieExternalModelResource } from "@automovie/interface";

import type { IAccessorSource } from "./accessor/IAccessorSource";
import type { IParsedContainer } from "./container/IParsedContainer";

/** A glTF document whose indices, ranges and payloads all resolve. */
export interface IGltfStructure {
  format: IParsedContainer["format"];
  document: Record<string, unknown>;
  nodes: unknown[];
  meshes: unknown[];
  skins: unknown[];
  animations: unknown[];
  /** Each node's parent index, an acyclic forest. */
  parentByIndex: readonly (number | undefined)[];
  /** Declared extension names, distinct and in code-unit order. */
  extensions: string[];
  /** Sidecar files, distinct and in code-unit order of their URIs. */
  resources: IAutoMovieExternalModelResource[];
  source: IAccessorSource;
}
