import type { IAutoMovieHumanPair } from "../anatomy/IAutoMovieHumanPair";
import type { IAutoMovieHumanEye } from "./IAutoMovieHumanEye";
import type { IAutoMovieHumanEyeGlobeMeasures } from "./IAutoMovieHumanEyeGlobeMeasures";
import type { IAutoMovieHumanMouth } from "./IAutoMovieHumanMouth";
import type { IAutoMovieHumanNose } from "./IAutoMovieHumanNose";

/** Resting eye, nose and mouth measurements between the Farkas landmarks. */
export interface IAutoMovieHumanFace {
  /** Eye openings; equal values retain a shared bilateral measurement. */
  eyePair: IAutoMovieHumanPair<IAutoMovieHumanEye>;

  /** Eyeballs behind the lids. Without them the published means of adults hold. */
  eyeGlobe?: IAutoMovieHumanEyeGlobeMeasures;

  /**
   * Euclidean three-dimensional distance between the two endocanthia,
   * millimetres.
   *
   * @minimum 10
   * @maximum 60
   */
  intercanthalWidth: number;

  /** Nose dimensions. */
  nose: IAutoMovieHumanNose;

  /** Closed-mouth dimensions. */
  mouth: IAutoMovieHumanMouth;
}
