import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieShotPair } from "./IAutoMovieShotPair";
import type { IAutoMovieShotSingle } from "./IAutoMovieShotSingle";

/** Composition change. Refuse until a supported trajectory law is available. */
export interface IAutoMovieShotMove {
  readonly type: "move";
  readonly location: IAutoMovieCompilerLocation;
  readonly from: IAutoMovieShotSingle | IAutoMovieShotPair;
  readonly to: IAutoMovieShotSingle | IAutoMovieShotPair;
  /**
   * Start in shot seconds.
   *
   * @minimum 0
   */
  readonly start: number;
  /**
   * End in shot seconds, strictly after start.
   *
   * @exclusiveMinimum 0
   */
  readonly end: number;
}
