import type { IAutoMovieTextureImageFacts } from "@automovie/interface";

/**
 * Map Radiance header media to linear and supported8-bit image media to srgb
 * environment intent.
 *
 * The existing viewer decoding policy determines the environment's single color
 * interpretation.
 *
 * Header facts are metadata; this does not inspect transfer-function chunks or
 * decoded pixels.
 *
 * The returned closed intent feeds cross-slot contradiction checks.
 *
 * One media comparison takes constant work.
 *
 * Environment and material consumers share the same request-local intent
 * ledger.
 *
 * Only a string literal escapes and no image/decoder is retained.
 */
export function environmentIntent(
  facts: IAutoMovieTextureImageFacts,
): "srgb" | "linear" {
  return facts.mediaType === "image/vnd.radiance" ? "linear" : "srgb";
}
