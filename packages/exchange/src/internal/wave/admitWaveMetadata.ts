import type {
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import { describeWaveAudioMetadata } from "./describeWaveAudioMetadata";

export function admitWaveMetadata(
  sourceRate: number,
  channels: IAutoMovieProductionWaveSourceFormat["channels"],
  header: IAutoMovieProductionWaveSourceFormat["header"],
  encoding: IAutoMovieProductionWaveSourceFormat["encoding"],
  outputRate: number,
): Pick<
  IAutoMovieDecodedProductionAudioAsset,
  "sourceFormat" | "processing"
> | null {
  if (sourceRate <= 0 || outputRate <= 0) return null;
  // nAvgBytesPerSec must fit the RIFF field even if sampleRate fits by itself.
  const bytesPerFrame: number = channels * (encoding === "pcm-s16le" ? 2 : 4);
  if (sourceRate > 0xffffffff / bytesPerFrame) return null;
  return describeWaveAudioMetadata(
    sourceRate,
    channels,
    header,
    encoding,
    outputRate,
  );
}
