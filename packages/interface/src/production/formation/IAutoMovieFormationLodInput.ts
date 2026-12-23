import type { IAutoMovieCompiledFormationLod } from "./IAutoMovieCompiledFormationLod";

/**
 * Inputs to the deterministic selector of a population's level of detail.
 *
 * `selectFormationLod` takes the first level whose `minimumPixels` the member
 * reaches, the last when it reaches none. It keeps the previous level while the
 * size is inside the deadband of the boundary between the two. The levels'
 * order is a premise that the selector does not recheck; an empty list throws.
 */
export interface IAutoMovieFormationLodInput<
  Lod extends Pick<
    IAutoMovieCompiledFormationLod,
    "tier" | "minimumPixels" | "deadband"
  > = IAutoMovieCompiledFormationLod,
> {
  /**
   * Levels, finest first, in strictly descending `minimumPixels`; at least one.
   *
   * @minItems 1
   */
  lod: readonly Lod[];

  /** Projected diameter of a representative member, pixels of the picture. */
  projectedPixels: number;

  /**
   * Level of the previous frame, or null on first selection; a level missing
   * from `lod` is treated as null.
   */
  previous: IAutoMovieCompiledFormationLod["tier"] | null;
}
