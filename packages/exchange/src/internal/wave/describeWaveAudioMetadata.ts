import type {
  IAutoMovieDecodedProductionAudioAsset,
} from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { describeSourceFormat } from "./describeSourceFormat";

/** Report the declared format, the mix and the sample-rate conversion. */
export function describeWaveAudioMetadata(
  format: AutoMovieIngestAudio.IWaveFormat,
  matrix: readonly [readonly number[]],
  outputRate: number,
): Pick<IAutoMovieDecodedProductionAudioAsset, "sourceFormat" | "processing"> {
  const resampled: boolean = format.sampleRate !== outputRate;
  const kept: boolean = matrix[0].length === 1 && matrix[0][0] === 1;
  return {
    sourceFormat: describeSourceFormat(format),
    processing: {
      kind: kept
        ? resampled
          ? "resample"
          : "copy"
        : resampled
          ? "downmix-resample"
          : "downmix",
      outputChannels: 1,
      outputSampleRate: outputRate,
      matrix: [[...matrix[0]]],
    },
  };
}
