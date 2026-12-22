import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** A number or a value derived from the dimensions of one worn thing. */
export type WornAmount<Dimension extends string> =
  IAutoMovieModelDeclaration.IBind<number, Dimension>;
