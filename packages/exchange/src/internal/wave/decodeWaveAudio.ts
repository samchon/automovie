import type { IAutoMovieDecodedProductionAudioAsset } from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IWaveSource } from "./IWaveSource";
import { chooseMonoMatrix } from "./chooseMonoMatrix";
import { decodeWaveSound } from "./decodeWaveSound";
import { describeWaveAudioMetadata } from "./describeWaveAudioMetadata";
import { readWave } from "./readWave";

/**
 * Decode one WAVE file into mono samples at a requested rate.
 *
 * One channel is kept, and the front left and right fold to their mean. Any other
 * layout without the caller's weights folds to its mean too, with a finding.
 *
 * @param props.path Asset path, used only in messages.
 * @param props.bytes Complete file bytes; they are only read.
 * @param props.sampleRate Output rate in samples per second. The file's own stands for
 *   one that is no positive whole number.
 * @param props.matrix One row of weights, one for each channel.
 * @returns The source facts as declared and new mono samples the caller owns.
 * @throws As {@link readWave} does.
 */
export function decodeWaveAudio(
  props: IAutoMovieDecodedProductionAudioAsset.IProps,
): AutoMovieIngestAudio.IAsset {
  const parsed: IWaveSource = readWave(props.path, props.bytes);
  const { format }: IWaveSource = parsed;
  const chosen: IAutoMovieGltfInspection.IFinding[] = [];
  const matrix: readonly [readonly number[]] = chooseMonoMatrix(
    format,
    props.matrix,
    chosen,
  );
  const sound: AutoMovieIngestAudio.ISound = decodeWaveSound(
    {
      path: props.path,
      bytes: props.bytes,
      sampleRate: props.sampleRate,
      matrix,
    },
    parsed,
  );
  const findings: IAutoMovieGltfInspection.IFinding[] = [
    ...(sound.findings ?? []),
    ...chosen,
  ];
  return {
    sourceSampleRate: format.sampleRate,
    sourceChannels: format.channels,
    sourceFrames: sound.frames,
    durationSeconds: sound.durationSeconds,
    ...describeWaveAudioMetadata(format, matrix, sound.sampleRate),
    samples: sound.channels[0]!,
    ...(findings.length === 0 ? {} : { findings }),
  };
}
