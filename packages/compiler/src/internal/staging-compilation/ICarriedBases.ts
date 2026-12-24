import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/** The ways on which the bases of roots lie, as far as the movement of what leads them is known. */
export interface ICarriedBases {
  /** One entry for each root that something leads, in the world and over the whole life of its body. */
  readonly carried: readonly IAutoMovieResolvedPieces[];

  /**
   * How many times more the bases are laid and the ways are asked, each time with what was laid
   * last, until no way changes any more.
   *
   * It counts how many bodies with a movement of their own lead one another. 0 says that these
   * ways are final.
   */
  readonly rounds: number;
}
