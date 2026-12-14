import {
  AutoMovieTextureBinding,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieCoreRenderTexture } from "../../render/AutoMovieCoreRenderTexture";
import { validateTextureReference } from "../model-validation/validateTextureReference";

/**
 * Admit a structured texture binding's coordinate set, color space and
 * transform scale against the slot's expected decoding. A legacy asset id
 * string carries none of those and is left alone.
 */
export function validateTextureBinding(
  binding: AutoMovieTextureBinding | null | undefined,
  path: string,
  expectedColorSpace: "srgb" | "linear",
  collector: IAutoMovieViolationAppendSink,
): void {
  if (binding === undefined || binding === null) return;
  validateTextureReference(
    AutoMovieCoreRenderTexture.normalizeBinding(binding, expectedColorSpace),
    path,
    expectedColorSpace,
    collector,
  );
}
