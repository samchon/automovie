import type { AutoMovieTextureBinding } from "@automovie/interface";

/**
 * Read the asset id a texture binding names: a bare id is itself the asset,
 * and a structured reference names it in `asset`.
 */
export function readTextureBindingAsset(
  binding: AutoMovieTextureBinding,
): string {
  return typeof binding === "string" ? binding : binding.asset;
}
