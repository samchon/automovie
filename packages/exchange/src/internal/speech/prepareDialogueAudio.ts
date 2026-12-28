import { AutoMovieGeometryPicture } from "@automovie/geometry";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { IS_LITTLE_ENDIAN } from "../wave/IS_LITTLE_ENDIAN";
import { decodeWaveAudio } from "../wave/decodeWaveAudio";
import { resampleProductionAudio } from "../wave/resampleProductionAudio";
import type { IPreparedDialogueAudio } from "./IPreparedDialogueAudio";

/**
 * Decode a WAVE recording once at its native rate, digest both raw and mono
 * float32 bytes, and resample once to `sampleRate` so multiple lines and cues
 * sharing the same immutable file avoid repeated decoding and resampling.
 */
export function prepareDialogueAudio(props: {
  readonly path: string;
  readonly bytes: Uint8Array;
  readonly sampleRate: number;
}): IPreparedDialogueAudio {
  const native: AutoMovieIngestAudio.IAsset = decodeWaveAudio({
    path: props.path,
    bytes: props.bytes,
  });
  const rateFindings: IAutoMovieGltfInspection.IFinding[] = [];
  const rate: number = native.sourceSampleRate;
  let sampleRate: number = props.sampleRate;
  if (!Number.isSafeInteger(sampleRate) || sampleRate <= 0) {
    rateFindings.push({
      path: "sampleRate",
      reason: `The wanted rate ${sampleRate} is no positive whole number of samples per second. The rate of the file, ${rate}, was kept.`,
    });
    sampleRate = rate;
  }
  if (
    native.sourceFormat.encoding !== "float-f32le" ||
    native.sourceChannels !== 1
  )
    rateFindings.push({
      path: "pcm",
      reason: `The receipt speaks of mono 32-bit float, but "${props.path}" has ${native.sourceChannels} channels of ${native.sourceFormat.encoding}. It was read as mono floats, and the digest is of these.`,
    });
  const { samples } = native;
  const floatBytes: Uint8Array = IS_LITTLE_ENDIAN
    ? new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength)
    : new Uint8Array(samples.byteLength);
  if (!IS_LITTLE_ENDIAN) {
    const view: DataView = new DataView(floatBytes.buffer);
    for (let i: number = 0; i < samples.length; i++)
      view.setFloat32(i * 4, samples[i]!, true);
  }
  const pcmDigest: string =
    AutoMovieGeometryPicture.digestAutoMovieBytes(floatBytes);
  const audio: AutoMovieIngestAudio.IAsset =
    sampleRate === rate
      ? native
      : {
          ...native,
          processing: {
            ...native.processing,
            kind:
              native.processing.kind === "copy"
                ? "resample"
                : "downmix-resample",
            outputSampleRate: sampleRate,
          },
          samples: resampleProductionAudio(native.samples, rate, sampleRate),
        };
  return {
    native,
    audio,
    pcmDigest,
    rateFindings,
  };
}
