import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** A place on a limb: how far out along the bow, and how far toward the string. */
export interface IBowLimbPlace<Dimension extends string> {
  readonly out: IAutoMovieModelDeclaration.IBind<number, Dimension>;
  readonly back: IAutoMovieModelDeclaration.IBind<number, Dimension>;
}
