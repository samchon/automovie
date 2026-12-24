import type { IAutoMovieModelShapePattern } from "@automovie/interface";

/** Limbs that bear limbs, with every level written out. The unit of its lengths is the caller's. */
export interface IGrowthRule extends Omit<
  IAutoMovieModelShapePattern.IGrowth,
  "type" | "levels"
> {
  readonly levels: readonly IAutoMovieModelShapePattern.ILimb[];
}
