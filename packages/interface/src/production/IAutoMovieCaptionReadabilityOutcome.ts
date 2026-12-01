import type { IAutoMovieCaptionReadabilityOutcomeEvaluated } from "./IAutoMovieCaptionReadabilityOutcomeEvaluated";
import type { IAutoMovieCaptionReadabilityOutcomeNotRun } from "./IAutoMovieCaptionReadabilityOutcomeNotRun";

/**
 * Profile-backed verdict or explicit measure-only outcome for one caption cue.
 * Missing profiles and segmentation mismatches retain measurements without a
 * verdict.
 */
export type IAutoMovieCaptionReadabilityOutcome =
  | IAutoMovieCaptionReadabilityOutcomeEvaluated
  | IAutoMovieCaptionReadabilityOutcomeNotRun;
