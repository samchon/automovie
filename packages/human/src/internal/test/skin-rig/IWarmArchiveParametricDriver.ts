import type { AutoMovieHumanParametricShape } from "../../../skeleton/body/AutoMovieHumanParametricShape";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

/**
 * Specimen-agnostic adapter hook supplied by a dedicated acceptance runner to
 * drive end-to-end `#5154` `AutoMovieHumanParametricShape` verification on a
 * decoded warm skin archive without embedding specimen presets inside general
 * test helpers.
 */
export interface IWarmArchiveParametricDriver {
  /**
   * Prepare the parametric evaluator for the decoded warm skin, reporting
   * one-time calibration setup separately from `AutoMovieHumanParametricShape.prepare`.
   */
  prepare(preparedSkin: IAutoMovieHumanPreparedSkin): {
    /** Wall-clock milliseconds spent assembling specimen calibration inputs. */
    readonly calibrationMs: number;

    /** Wall-clock milliseconds spent in `AutoMovieHumanParametricShape.prepare`. */
    readonly prepareMs: number;

    /** Evaluate the exact neutral reference frame (`identity === true`). */
    evaluateNeutral(): AutoMovieHumanParametricShape.IFrame;

    /** Evaluate step `step` (`1..totalSteps`) along a supported slider drag. */
    evaluateStep(
      step: number,
      totalSteps: number,
    ): AutoMovieHumanParametricShape.IFrame;
  };
}
