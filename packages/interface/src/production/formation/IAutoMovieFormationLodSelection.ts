import type { IAutoMovieCompiledFormationLod } from "./IAutoMovieCompiledFormationLod";

/**
 * One automatic choice of a level of detail.
 *
 * `lod` is an element of the input's tier array, not a copy, so comparing it by
 * identity against the input tiers is valid.
 */
export interface IAutoMovieFormationLodSelection<
  Lod extends Pick<
    IAutoMovieCompiledFormationLod,
    "tier" | "minimumPixels" | "deadband"
  > = IAutoMovieCompiledFormationLod,
> {
  /** Selected tier, the same object as one element of the input `lod`. */
  lod: Lod;
}
