import type {
  AutoMovieTextureBinding,
  IAutoMovieTextureReference,
} from "@automovie/interface";

/*
 * A material slot's texture binding: either an asset path shorthand or a full
 * texture reference.
 */
export namespace materialTextureBinding {
  /*
   * The asset path the binding names.
   */
  export function asset(binding: AutoMovieTextureBinding): string {
    return typeof binding === "string" ? binding : binding.asset;
  }

  /*
   * The binding as a full reference. The slot owns the color space of
   * shorthand; a reference carries its own choices.
   */
  export function normalize(
    binding: AutoMovieTextureBinding,
    colorSpace: IAutoMovieTextureReference["colorSpace"],
  ): IAutoMovieTextureReference {
    return typeof binding === "string"
      ? { asset: binding, texCoord: 0, colorSpace }
      : binding;
  }
}
