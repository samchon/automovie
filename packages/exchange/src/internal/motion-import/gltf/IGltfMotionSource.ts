import type { IAutoMovieMotionImport } from "@automovie/interface";

import type { IGltfStructure } from "../../gltf/IGltfStructure";

/** An opened glTF source of motion with the files that it loaded. */
export interface IGltfMotionSource {
  structure: IGltfStructure;

  /** One entry for each sidecar file, in the order of the first request. */
  resources: IAutoMovieMotionImport.IResource[];

  /** What was mended or left out so far. Every later reader adds its own. */
  findings: IAutoMovieMotionImport.IFinding[];
}
