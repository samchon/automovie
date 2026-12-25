import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieProductionFrameRate } from "../../production";

/** An exact film boundary independent of rounded display seconds. */
export interface IAutoMovieShotFrame {
  readonly type: "frame";
  /**
   * Frame boundary index.
   *
   * @minimum 0
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  readonly frame: number;
  readonly rate: IAutoMovieProductionFrameRate;
  readonly location?: IAutoMovieCompilerLocation;
}
