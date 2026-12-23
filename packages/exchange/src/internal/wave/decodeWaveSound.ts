import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IWaveSource } from "./IWaveSource";
import { fail } from "./fail";
import { mixChannels } from "./mixChannels";
import { readWave } from "./readWave";
import { readWaveChannels } from "./readWaveChannels";
import { resampleProductionAudio } from "./resampleProductionAudio";

/**
 * Decode a WAVE file of any channel count, mix it as the caller says and move
 * it to the wanted rate.
 *
 * Another rate is reached by band-limited windowed-sinc interpolation with
 * fixed coefficients (`resampleProductionAudio`, after Smith and Gossett, ICASSP
 * 1984) to `round(frames * rate / sourceRate)` samples, which may round to zero
 * for a short source and a low rate.
 *
 * @throws `Audio asset "<path>" [<reason>] <message>` for a refused field,
 *   matrix, rate or budget.
 */
export function decodeWaveSound(
  props: AutoMovieIngestAudio.ISoundProps,
): AutoMovieIngestAudio.ISound {
  const { path, bytes }: AutoMovieIngestAudio.ISoundProps = props;
  const matrix: AutoMovieIngestAudio.ISound["matrix"] = props.matrix ?? null;
  const source: IWaveSource = readWave(path, bytes);
  const { sampleRate: from, channels: count }: IWaveSource["format"] =
    source.format;
  const sampleRate: number = props.sampleRate ?? from;
  if (!Number.isSafeInteger(sampleRate) || sampleRate <= 0)
    fail(
      path,
      "decode-rate",
      `cannot be decoded at ${sampleRate} Hz: a decode target rate is a positive whole number of samples per second.`,
    );
  if (
    matrix !== null &&
    (matrix.length === 0 ||
      matrix.some((row: readonly number[]): boolean => row.length !== count))
  )
    fail(
      path,
      "matrix",
      `holds ${count} channels, so each output of the matrix needs ${count} weights.`,
    );
  const outputs: number = matrix?.length ?? count;
  const held: number =
    4 *
    Math.max(
      count * source.frames,
      outputs * Math.ceil((source.frames * sampleRate) / from),
    );
  if (props.maxBytes !== undefined && held > props.maxBytes)
    fail(
      path,
      "maxBytes",
      `needs ${held} bytes of samples, more than the budget of ${props.maxBytes}.`,
    );
  const read: Float32Array[] = readWaveChannels(bytes, source);
  const mixed: Float32Array[] = matrix === null ? read : mixChannels(read, matrix);
  return {
    format: source.format,
    frames: source.frames,
    durationSeconds: source.frames / from,
    sampleRate,
    matrix,
    channels:
      sampleRate === from
        ? mixed
        : mixed.map((channel: Float32Array): Float32Array =>
            resampleProductionAudio(channel, from, sampleRate),
          ),
  };
}
