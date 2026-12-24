import type { AutoMovieExternalModelResourceResolver } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";

/** The declared buffers and every place their bytes can come from. */
export interface IReadGltfPayloadsProps {
  format: "gltf" | "glb";
  bin: Uint8Array | null;
  buffers: readonly Record<string, unknown>[];
  resolveResource?: AutoMovieExternalModelResourceResolver;
  findings: IAutoMovieGltfInspection.IFinding[];
}
