import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Mean of the hair in one cell of a cut. */
export interface IHumanHairWitness {
  /** Place, figure metres. */
  readonly position: AutoMovieVector3Tuple;

  /** Slope of the hair's density toward its open side. */
  readonly tilt: AutoMovieVector3Tuple;

  /** Shade, three factors of the cut's colour. */
  readonly colour: AutoMovieVector3Tuple;
}
