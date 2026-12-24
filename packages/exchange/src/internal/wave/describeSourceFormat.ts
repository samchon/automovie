import type { IAutoMovieProductionWaveSourceFormat } from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { WAVE_ENCODINGS } from "./WAVE_ENCODINGS";

/** State the declaration of a WAVE file as a production records it. */
export function describeSourceFormat(
  format: AutoMovieIngestAudio.IWaveFormat,
): IAutoMovieProductionWaveSourceFormat {
  const {
    channels,
    header,
    mask,
    encoding: { type, containerBits, validBits },
  }: AutoMovieIngestAudio.IWaveFormat = format;
  const encoding: IAutoMovieProductionWaveSourceFormat.Encoding = (
    Object.keys(
      WAVE_ENCODINGS,
    ) as IAutoMovieProductionWaveSourceFormat.Encoding[]
  ).find(
    (key: IAutoMovieProductionWaveSourceFormat.Encoding): boolean =>
      WAVE_ENCODINGS[key].type === type &&
      WAVE_ENCODINGS[key].containerBits === containerBits,
  )!;
  return {
    kind: "wave",
    header,
    encoding,
    containerBits,
    validBits,
    sampleRate: format.sampleRate,
    channels,
    layout: {
      kind: channels === 1 ? "mono" : channels === 2 ? "stereo" : "multichannel",
      speakers: [...format.speakers],
      source:
        mask !== null
          ? "channel-mask"
          : channels <= 2
            ? "legacy-default"
            : "undeclared",
      mask,
    },
    subFormatGuid: format.subFormatGuid,
  };
}
