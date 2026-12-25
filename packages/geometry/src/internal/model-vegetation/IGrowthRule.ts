import type { IAutoMovieModelShapePattern } from "@automovie/interface";

/** A growth, whether an element or a round skin follows its limbs. */
export type IGrowthRule = Readonly<Omit<IAutoMovieModelShapePattern.IRound, "type">>;
