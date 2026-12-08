import type {
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionAudioProcessing,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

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

// Construct only after readers have identified the format's channel and codec.
function describeSourceFormat(
  sampleRate: number,
  channels: IAutoMovieProductionWaveSourceFormat["channels"],
  header: IAutoMovieProductionWaveSourceFormat["header"],
  encoding: IAutoMovieProductionWaveSourceFormat["encoding"],
): IAutoMovieProductionWaveSourceFormat {
  if (header === "wave-format-ex") {
    const legacyLayout: ILegacyLayout =
      channels === 1
        ? {
            channels,
            layout: {
              kind: "mono",
              speakers: ["front-center"],
              source: "legacy-default",
              mask: null,
            },
          }
        : {
            channels,
            layout: {
              kind: "stereo",
              speakers: ["front-left", "front-right"],
              source: "legacy-default",
              mask: null,
            },
          };
    return encoding === "pcm-s16le"
      ? {
          kind: "wave",
          header,
          encoding,
          containerBits: 16,
          validBits: 16,
          sampleRate,
          ...legacyLayout,
          subFormatGuid: null,
        }
      : {
          kind: "wave",
          header,
          encoding,
          containerBits: 32,
          validBits: 32,
          sampleRate,
          ...legacyLayout,
          subFormatGuid: null,
        };
  }
  const maskedLayout: IMaskedLayout =
    channels === 1
      ? {
          channels,
          layout: {
            kind: "mono",
            speakers: ["front-center"],
            source: "channel-mask",
            mask: 0x4,
          },
        }
      : {
          channels,
          layout: {
            kind: "stereo",
            speakers: ["front-left", "front-right"],
            source: "channel-mask",
            mask: 0x3,
          },
        };
  return encoding === "pcm-s16le"
    ? {
        kind: "wave",
        header,
        encoding,
        containerBits: 16,
        validBits: 16,
        sampleRate,
        ...maskedLayout,
        subFormatGuid: "00000001-0000-0010-8000-00aa00389b71",
      }
    : {
        kind: "wave",
        header,
        encoding,
        containerBits: 32,
        validBits: 32,
        sampleRate,
        ...maskedLayout,
        subFormatGuid: "00000003-0000-0010-8000-00aa00389b71",
      };
}

type ILegacyLayout =
  | IAutoMovieProductionWaveSourceFormat.IMono<IAutoMovieProductionWaveSourceFormat.ILegacyLayout>
  | IAutoMovieProductionWaveSourceFormat.IStereo<IAutoMovieProductionWaveSourceFormat.ILegacyLayout>;

type IMaskedLayout =
  | IAutoMovieProductionWaveSourceFormat.IMono<IAutoMovieProductionWaveSourceFormat.IMonoMask>
  | IAutoMovieProductionWaveSourceFormat.IStereo<IAutoMovieProductionWaveSourceFormat.IStereoMask>;
