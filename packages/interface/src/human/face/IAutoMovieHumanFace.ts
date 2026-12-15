import type { IAutoMovieHumanEye } from "./IAutoMovieHumanEye";
import type { IAutoMovieHumanMouth } from "./IAutoMovieHumanMouth";
import type { IAutoMovieHumanNose } from "./IAutoMovieHumanNose";
import type { IAutoMovieHumanPair } from "../anatomy/IAutoMovieHumanPair";

/** Resting eye, nose and mouth measurements between the Farkas landmarks. */
export interface IAutoMovieHumanFace {
  /** Eye openings; equal values retain a shared bilateral measurement. */
  eyePair: IAutoMovieHumanPair<IAutoMovieHumanEye>;

  /**
   * Euclidean three-dimensional distance between the two endocanthia,
   * millimetres.
   *
   * Accepted range [10, 60].
   */
  intercanthalWidth: number;

  /** Nose dimensions. */
  nose: IAutoMovieHumanNose;

  /** Closed-mouth dimensions. */
  mouth: IAutoMovieHumanMouth;
}
