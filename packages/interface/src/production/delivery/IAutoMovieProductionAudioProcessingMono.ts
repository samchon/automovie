import type { IAutoMovieProductionAudioProcessing } from "./IAutoMovieProductionAudioProcessing";

/** The conversion of a mono source: a copy or a resample. */
export interface IAutoMovieProductionAudioProcessingMono
  extends IAutoMovieProductionAudioProcessing.IOutput {
  /** Copy a mono source at the target rate, or resample it at another rate. */
  kind: "copy" | "resample";

  /** One output channel reads the single input channel at unit gain. */
  matrix: readonly [readonly [1]];
}
