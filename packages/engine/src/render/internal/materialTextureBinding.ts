import type {
  AutoMovieTextureBinding,
  IAutoMovieTextureReference,
} from "@automovie/interface";

export function materialTextureBindingAsset(
  binding: AutoMovieTextureBinding,
): string {
  return typeof binding === "string" ? binding : binding.asset;
}

// The slot owns the color space of shorthand; a reference carries its own choices.
export function normalizeMaterialTextureBinding(
  binding: AutoMovieTextureBinding,
  colorSpace: IAutoMovieTextureReference["colorSpace"],
): IAutoMovieTextureReference {
  return typeof binding === "string"
    ? { asset: binding, texCoord: 0, colorSpace }
    : binding;
}
