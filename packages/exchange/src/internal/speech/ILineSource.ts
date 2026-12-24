import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/** A receipt beside the line it should belong to and what its sound measures. */
export interface ILineSource {
  /** The parsed receipt. */
  readonly record: Record<string, unknown>;

  readonly line: AutoMovieIngestAudio.IRecordingProps["line"];

  /** Samples per second of the sound file. */
  readonly sampleRate: number;

  /** Samples of each channel in the sound file. */
  readonly frames: number;

  /** Digest of the sound under the rule of the receipt. */
  readonly digest: string;

  /** Receives what the receipt lacks or states otherwise. */
  readonly findings: IAutoMovieGltfInspection.IFinding[];
}
