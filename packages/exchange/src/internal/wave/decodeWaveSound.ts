import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IWaveSource } from "./IWaveSource";
import { RESAMPLE_KERNEL } from "./RESAMPLE_KERNEL";
import { fail } from "./fail";
import { fitWaveMatrix } from "./fitWaveMatrix";
import { mixChannels } from "./mixChannels";
import { readWave } from "./readWave";
import { readWaveChannels } from "./readWaveChannels";
import { resampleProductionChannels } from "./resampleProductionChannels";

/**
 * Decode a WAVE file of any channel count, mix it as the caller says and move
 * it to the wanted rate.
 *
 * Another rate is reached by band-limited windowed-sinc interpolation with
 * fixed coefficients (`resampleProductionAudio`, after Smith and Gossett, ICASSP
 * 1984) to `round(frames * rate / sourceRate)` samples, which may round to zero
 * for a short source and a low rate. A wanted rate that is none leaves the file's own,
 * and a row of another width is fitted to the channels, each with a finding.
 *
 * @throws `Audio asset "<path>" [<reason>] <message>` for a file that `readWave` cannot
 *   read and for a passed budget.
 */
export function decodeWaveSound(
  props: AutoMovieIngestAudio.ISoundProps,
  parsed?: IWaveSource,
): AutoMovieIngestAudio.ISound {
  const { path, bytes }: AutoMovieIngestAudio.ISoundProps = props;
  const source: IWaveSource = parsed ?? readWave(path, bytes);
  const findings: IAutoMovieGltfInspection.IFinding[] = [...source.findings];
  const { sampleRate: from, channels: count }: IWaveSource["format"] =
    source.format;
  let sampleRate: number = props.sampleRate ?? from;
  if (!Number.isSafeInteger(sampleRate) || sampleRate <= 0) {
    findings.push({
      path: "decode-rate",
      reason: `${sampleRate} is no positive whole number of samples per second. The rate of the file, ${from}, was kept.`,
    });
    sampleRate = from;
  }
  if (props.matrix?.length === 0)
    findings.push({
      path: "matrix",
      reason: "The matrix has no row. The channels were kept apart.",
    });
  const matrix: AutoMovieIngestAudio.ISound["matrix"] =
    props.matrix === undefined || props.matrix.length === 0
      ? null
      : fitWaveMatrix(props.matrix, count, findings);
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
  const read: Float32Array[] = readWaveChannels(bytes, source, findings);
  const mixed: Float32Array[] = matrix === null
    ? read
    : mixChannels(read, matrix);
  return {
    format: source.format,
    frames: source.frames,
    durationSeconds: source.frames / from,
    sampleRate,
    matrix,
    channels:
      sampleRate === from
        ? mixed
        : resampleProductionChannels(mixed, from, sampleRate, RESAMPLE_KERNEL),
    ...(findings.length === 0 ? {} : { findings }),
  };
}
