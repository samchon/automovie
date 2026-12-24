import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import { convertHumanMeasurements } from "../../internal/parameter-resolution/convertHumanMeasurements";
import type { IAutoMovieHumanMeasurements } from "../../typings/IAutoMovieHumanMeasurements";
import type { AutoMovieHumanParameters } from "./AutoMovieHumanParameters";

/** Compact body measurements turned into Human parameters. */
export namespace AutoMovieHumanMeasurements {
  /** Human parameters, their provenance and their resolved body measures. */
  export interface IConversion {
    /** Original compact observations and head, before any survey inference. */
    readonly author: AutoMovieHumanParameters.IAdmission;
    /**
     * Construction input: the supplied measurements and survey estimates in
     * `body.anatomy`, and the baseline head's supplied fields.
     *
     * The anatomy mixes observations with estimates. Save `estimate` to keep
     * the two apart.
     */
    readonly parameters: Readonly<IAutoMovieHumanParameters>;

    /**
     * The supplied measurements in `observed`, survey estimates in `inferred`
     * and fields without an estimate in `missing`.
     */
    readonly estimate: AutoMovieHumanParameters.IBodyEstimate;

    /**
     * Every body measure of `parameters` from `AutoMovieHumanBodyAnatomy.resolve`.
     * Fields in `estimate.missing` take that resolver's defaults.
     */
    readonly measures: IAutoMovieHumanBodyMeasures;
  }

  /**
   * Build Human parameters from compact measurements and a baseline head.
   *
   * Supplied values pass unchanged. A measure of `IAutoMovieHumanBodyAnatomy`
   * beside the compact ones is read as well. {@link AutoMovieHumanParameters.estimateBody} predicts the
   * omitted fields it models from `sex`, `stature` and `prior`, under its
   * survey limits. The head keeps every supplied field.
   *
   * Reports a measurement outside its domain, contradictory measurements at one
   * site, invalid covariates and an invalid head, and converts them mended as
   * {@link AutoMovieHumanParameters.resolve} does. Findings follow body
   * declaration order, then the covariates, then head declaration order.
   */
  export function convert(
    measurements: IAutoMovieHumanMeasurements,
    prior: IAutoMovieHumanSurveyPrior,
    head: IAutoMovieHumanHeadIdentity,
  ): IAutoMovieResult<IConversion, IAutoMovieHumanError, IConversion | null> {
    return convertHumanMeasurements(measurements, prior, head);
  }
}
