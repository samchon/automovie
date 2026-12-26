import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The straight floor under a chin in the median plane, in millimetres: left, up and forward. */
export interface IHumanChinFloor {
  readonly menton: AutoMovieVector3Tuple;
  /** Unit way from the menton back along the floor. */
  readonly way: AutoMovieVector3Tuple;
  /** The floor runs back this far at least before it meets the throat. */
  readonly shortest: number;
  /** End of the shortest floor, before which no throat may meet it. */
  readonly end: AutoMovieVector3Tuple;
}
