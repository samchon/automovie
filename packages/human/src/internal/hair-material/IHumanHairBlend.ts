import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Pigmented strands among the lighter ones that the material's colour shows. */
export interface IHumanHairBlend {
  /**
   * Chance that a strand is white.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly share: number;

  /** Linear colour of a pigmented strand over that of a white one. */
  readonly pigment: AutoMovieVector3Tuple;
}
