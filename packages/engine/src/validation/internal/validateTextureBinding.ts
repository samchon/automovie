import { AutoMovieTextureBinding } from "@automovie/interface";
import type { IAutoMovieViolationAppendSink } from "@automovie/interface";
import { AutoMovieEngineRenderTexture } from "../../render/AutoMovieEngineRenderTexture";
import { validateTextureReference } from "./validateTextureReference";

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
    AutoMovieEngineRenderTexture.normalizeBinding(binding, expectedColorSpace),
    path,
    expectedColorSpace,
    collector,
  );
}
