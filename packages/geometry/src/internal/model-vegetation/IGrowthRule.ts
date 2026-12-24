import type { IAutoMovieModelShapePattern } from "@automovie/interface";

/** Limbs that bear limbs, with every level written out. */
export interface IGrowthRule extends Omit<
  IAutoMovieModelShapePattern.IGrowth,
  "type" | "levels"
> {
  readonly levels: readonly IAutoMovieModelShapePattern.ILevel[];
}
