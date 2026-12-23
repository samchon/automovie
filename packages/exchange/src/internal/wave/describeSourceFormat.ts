import type {
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import type { ILegacyLayout } from "./ILegacyLayout";
import type { IMaskedLayout } from "./IMaskedLayout";

/**
 * State a format in the literals of its type.
 *
 * @todo Waits for the interface: `IAutoMovieProductionWaveSourceFormat` must be one
 *   record with any encoding, channels, mask and speakers. Then the format that
 *   `readWave` returns replaces this function.
 */
export function describeSourceFormat(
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
