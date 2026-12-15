import type { IAutoMovieProductionAudioProcessing } from "./IAutoMovieProductionAudioProcessing";

/** The conversion of a stereo source: an equal-gain downmix to mono. */
export interface IAutoMovieProductionAudioProcessingStereo
  extends IAutoMovieProductionAudioProcessing.IOutput {
  /** Downmix stereo, then resample it when a different rate is requested. */
  kind: "downmix" | "downmix-resample";

  /** One output channel reads both input channels at equal gain. */
  matrix: readonly [readonly [0.5, 0.5]];
}
