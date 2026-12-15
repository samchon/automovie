import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanHeadInputsOf } from "../../../internal/head/head-inputs/humanHeadInputsOf";

/** World-unit head inputs and the common C7 datum, before either head or torso originals. */
export namespace AutoMovieHumanHeadInputs {
  /**
   * Resolve identity and shared neck context from actual supplied/resolved inputs.
   *
   * The ankle-relative C7 datum precedes either source. A whole-section
   * anterior maximum does not locate the midsagittal front neck point.
   * Its X is instead a dependent point of the common base-path family,
   * whose public tape is closed explicitly after the normal definition.
   */
  export function of(
    parameters: IAutoMovieHumanParameters,
    anatomy: IAutoMovieHumanBodyMeasures,
    sex: number,
    fat: number,
  ): IAutoMovieHumanHeadInputs {
    return humanHeadInputsOf(parameters, anatomy, sex, fat);
  }
}
