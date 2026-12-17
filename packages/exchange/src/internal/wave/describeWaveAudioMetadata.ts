import type {
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionAudioProcessing,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import { describeSourceFormat } from "./describeSourceFormat";

/** Report the decoded channel layout, downmix and sample-rate conversion. */
export function describeWaveAudioMetadata(
  sourceRate: number,
  channels: IAutoMovieProductionWaveSourceFormat["channels"],
  header: IAutoMovieProductionWaveSourceFormat["header"],
  encoding: IAutoMovieProductionWaveSourceFormat["encoding"],
  outputRate: number,
): Pick<IAutoMovieDecodedProductionAudioAsset, "sourceFormat" | "processing"> {
  const resampled: boolean = sourceRate !== outputRate;
  const processing: IAutoMovieProductionAudioProcessing =
    channels === 1
      ? {
          kind: resampled ? "resample" : "copy",
          outputChannels: 1,
          outputSampleRate: outputRate,
          matrix: [[1]],
        }
      : {
          kind: resampled ? "downmix-resample" : "downmix",
          outputChannels: 1,
          outputSampleRate: outputRate,
          matrix: [[0.5, 0.5]],
        };
  return {
    sourceFormat: describeSourceFormat(sourceRate, channels, header, encoding),
    processing,
  };
}
