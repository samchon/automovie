import type {
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { SUBFORMAT_TAIL } from "./SUBFORMAT_TAIL";
import { WAVE_ENCODINGS } from "./WAVE_ENCODINGS";
import { WAVE_FORMAT_FLOAT } from "./WAVE_FORMAT_FLOAT";
import { WAVE_FORMAT_PCM } from "./WAVE_FORMAT_PCM";
import { chooseMonoMatrix } from "./chooseMonoMatrix";
import { describeWaveAudioMetadata } from "./describeWaveAudioMetadata";
import { nameWaveSpeakers } from "./nameWaveSpeakers";
import { waveGuid } from "./waveGuid";

/**
 * Report what the decoder would say of a source with the given header, or null when a
 * WAVE file cannot declare its rate.
 */
export function admitWaveMetadata(
  sourceRate: number,
  channels: IAutoMovieProductionWaveSourceFormat["channels"],
  header: IAutoMovieProductionWaveSourceFormat["header"],
  encoding: IAutoMovieProductionWaveSourceFormat["encoding"],
  outputRate: number,
  layout: AutoMovieIngestAudio.IWaveLayout = {},
): Pick<
  IAutoMovieDecodedProductionAudioAsset,
  "sourceFormat" | "processing"
> | null {
  if (
    !Number.isSafeInteger(sourceRate) ||
    sourceRate <= 0 ||
    !Number.isSafeInteger(outputRate) ||
    outputRate <= 0
  )
    return null;
  const {
    type,
    containerBits,
  }: Omit<AutoMovieIngestAudio.IWaveFormat["encoding"], "validBits"> =
    WAVE_ENCODINGS[encoding];
  // nAvgBytesPerSec must fit the RIFF field even if sampleRate fits by itself.
  if (sourceRate > 0xffffffff / ((channels * containerBits) / 8)) return null;
  const extensible: boolean = header === "wave-format-extensible";
  const mask: number | null = extensible
    ? (layout.mask ?? (channels === 1 ? 0x4 : channels === 2 ? 0x3 : 0))
    : null;
  const format: AutoMovieIngestAudio.IWaveFormat = {
    container: "RIFF",
    header,
    encoding: { type, containerBits, validBits: containerBits },
    sampleRate: sourceRate,
    channels,
    mask,
    speakers: nameWaveSpeakers(channels, mask),
    subFormatGuid: extensible
      ? waveGuid(
          Uint8Array.of(
            type === "float" ? WAVE_FORMAT_FLOAT : WAVE_FORMAT_PCM,
            0,
            ...SUBFORMAT_TAIL,
          ),
        )
      : null,
  };
  // The decoder tells of a fold that nobody chose when it reads such a file.
  return describeWaveAudioMetadata(
    format,
    chooseMonoMatrix(format, layout.matrix, []),
    outputRate,
  );
}
