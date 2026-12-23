import type {
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IWaveSource } from "./IWaveSource";
import { decodeWaveSound } from "./decodeWaveSound";
import { describeWaveAudioMetadata } from "./describeWaveAudioMetadata";
import { fail } from "./fail";
import { hex8 } from "./hex8";
import { readWave } from "./readWave";

/**
 * Decode one WAVE file into mono samples at a requested rate, two channels
 * folding to their mean.
 *
 * The result's type names 16-bit PCM and 32-bit float in front-center mono or
 * front-left and front-right stereo, so a file of another format is refused
 * here. `decodeWaveSound` reads those.
 *
 * @todo Waits for the interface: `IAutoMovieDecodedProductionAudioAsset` must
 *   hold any encoding, channel count and speakers. Then `subsetOf` goes and the
 *   caller gives the matrix.
 * @param props.path Asset path, used only in refusal messages.
 * @param props.bytes Complete file bytes; they are only read.
 * @param props.sampleRate Output rate in samples per second; a positive safe
 *   integer.
 * @returns The source facts as declared and new mono samples the caller owns.
 * @throws `Audio asset "<path>" [<reason>] <message>` for a refused field.
 */
export function decodeWaveAudio(
  props: IAutoMovieDecodedProductionAudioAsset.IProps,
): IAutoMovieDecodedProductionAudioAsset {
  const source: IWaveSource = readWave(props.path, props.bytes);
  const { channels, encoding } = subsetOf(props.path, source.format);
  const sound: AutoMovieIngestAudio.ISound = decodeWaveSound({
    path: props.path,
    bytes: props.bytes,
    sampleRate: props.sampleRate,
    matrix: channels === 1 ? [[1]] : [[0.5, 0.5]],
  });
  return {
    sourceSampleRate: sound.format.sampleRate,
    sourceChannels: channels,
    sourceFrames: sound.frames,
    durationSeconds: sound.durationSeconds,
    ...describeWaveAudioMetadata(
      sound.format.sampleRate,
      channels,
      sound.format.header,
      encoding,
      props.sampleRate,
    ),
    samples: sound.channels[0]!,
  };
}

/** The format as the older type names it, or a refusal. */
function subsetOf(
  path: string,
  format: AutoMovieIngestAudio.IWaveFormat,
): Pick<IAutoMovieProductionWaveSourceFormat, "channels" | "encoding"> {
  const {
    channels,
    mask,
    encoding: { type, containerBits, validBits },
  }: AutoMovieIngestAudio.IWaveFormat = format;
  const named: string =
    "This reader returns the mono of 16-bit PCM or 32-bit float, front-center or front-left/front-right; decodeSound reads the others.";
  if (channels !== 1 && channels !== 2)
    return fail(
      path,
      "unsupported-wave-channels",
      `declares ${channels} channels. ${named}`,
    );
  if (containerBits !== (type === "float" ? 32 : 16) || validBits !== containerBits)
    fail(
      path,
      "unsupported-wave-precision",
      `carries ${validBits} valid bits of ${type} samples in a ${containerBits}-bit container. ${named}`,
    );
  if (mask !== null && mask !== (channels === 1 ? 0x4 : 0x3))
    fail(
      path,
      "unsupported-wave-layout",
      `declares channel mask ${hex8(mask)} for ${channels} channels. ${named}`,
    );
  return {
    channels,
    encoding: type === "float" ? "float-f32le" : "pcm-s16le",
  };
}
