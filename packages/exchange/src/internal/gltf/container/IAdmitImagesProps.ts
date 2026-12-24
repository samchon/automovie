import type { AutoMovieExternalModelResourceResolver } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";

/** The declared images and the places their bytes can come from. */
export interface IAdmitImagesProps {
  images: readonly Record<string, unknown>[];
  bufferViews: readonly unknown[];
  resolveResource?: AutoMovieExternalModelResourceResolver;
  findings: IAutoMovieGltfInspection.IFinding[];
}
