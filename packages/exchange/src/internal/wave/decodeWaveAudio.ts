import type { IAutoMovieDecodedProductionAudioAsset } from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IWaveSource } from "./IWaveSource";
import { chooseMonoMatrix } from "./chooseMonoMatrix";
import { decodeWaveSound } from "./decodeWaveSound";
import { describeWaveAudioMetadata } from "./describeWaveAudioMetadata";
import { fail } from "./fail";
import { readWave } from "./readWave";

/**
 * Decode one WAVE file into mono samples at a requested rate.
 *
 * One channel is kept, and the front left and right fold to their mean. The caller
 * weights the channels of any other layout, because its header decides no fold.
 *
 * @param props.path Asset path, used only in refusal messages.
 * @param props.bytes Complete file bytes; they are only read.
 * @param props.sampleRate Output rate in samples per second; a positive safe
 *   integer.
 * @param props.matrix One row of weights, one for each channel.
 * @returns The source facts as declared and new mono samples the caller owns.
 * @throws `Audio asset "<path>" [<reason>] <message>` for a refused field.
 */
export function decodeWaveAudio(
  props: IAutoMovieDecodedProductionAudioAsset.IProps,
): IAutoMovieDecodedProductionAudioAsset {
  const { format }: IWaveSource = readWave(props.path, props.bytes);
  const matrix: readonly [readonly number[]] =
    props.matrix ??
    chooseMonoMatrix(format) ??
    fail(
      props.path,
      "matrix",
      `holds ${format.channels} channels (${format.speakers.map((speaker: string | null): string => speaker ?? "no speaker").join(", ")}), whose mix to mono is a choice. Give a matrix of one row with ${format.channels} weights, or keep them apart by decodeSound.`,
    );
  if ((matrix as readonly (readonly number[])[]).length !== 1)
    fail(props.path, "matrix", "becomes mono, so its matrix has one row.");
  const sound: AutoMovieIngestAudio.ISound = decodeWaveSound({
    path: props.path,
    bytes: props.bytes,
    sampleRate: props.sampleRate,
    matrix,
  });
  return {
    sourceSampleRate: format.sampleRate,
    sourceChannels: format.channels,
    sourceFrames: sound.frames,
    durationSeconds: sound.durationSeconds,
    ...describeWaveAudioMetadata(format, matrix, props.sampleRate),
    samples: sound.channels[0]!,
  };
}
