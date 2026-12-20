import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/** A residual reading with the gradient and jet kept for derivatives. */
export interface ICreateConstructionSkinCutSample {
  u: number;
  jet: IAutoMovieSolidSurface.IJet;
  weights: number[];
  gradient: AutoMovieVector3Tuple;
  F: number;
  Fu: number;
}
