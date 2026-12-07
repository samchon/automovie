import type { IAutoMovieSwivelArcs } from "@automovie/interface";

/**
 * The readings' vectors on a branch: the flexion's and the abduction's signed
 * sinusoids and the cosine along the forearm's own axis.
 */
export interface IPointed {
  flexion: IAutoMovieSwivelArcs.ISinusoid;
  abduction: IAutoMovieSwivelArcs.ISinusoid;
  cosine: IAutoMovieSwivelArcs.ISinusoid;
}
