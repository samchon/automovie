import type { IAutoMovieVector3 } from "@automovie/interface";

/** The nearest places of two surfaces, with the direction square to both. */
export interface ITouchPlane {
  /** Unit direction in the world from the side that bears to the other one. */
  readonly normal: IAutoMovieVector3;

  /** The nearest place of the side that bears, in the world. */
  readonly below: IAutoMovieVector3;

  /** The same of the other side. */
  readonly above: IAutoMovieVector3;

  /** Metres by which both places may lie outside of their surfaces. */
  readonly slack: number;
}
