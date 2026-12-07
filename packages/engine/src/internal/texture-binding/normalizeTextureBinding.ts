import type {
  AutoMovieTextureBinding,
  IAutoMovieTextureReference,
} from "@automovie/interface";

/**
 * Normalize a texture binding to its canonical reference for the slot it
 * fills: a bare asset id becomes UV set 0 in the slot's `colorSpace` with no
 * transform or sampler, and a structured reference is returned unchanged.
 */
export function normalizeTextureBinding(
  binding: AutoMovieTextureBinding,
  colorSpace: IAutoMovieTextureReference["colorSpace"],
): IAutoMovieTextureReference {
  return typeof binding === "string"
    ? { asset: binding, texCoord: 0, colorSpace }
    : binding;
}
