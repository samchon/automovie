import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/** A WAVE file's declared format and where its samples lie. */
export interface IWaveSource {
  /** What the header declares, or what was read in its place. */
  readonly format: AutoMovieIngestAudio.IWaveFormat;

  /** Byte offset of the first sample. */
  readonly offset: number;

  /** Whole samples of each channel. */
  readonly frames: number;

  /** Where the file contradicts itself and how it was read. */
  readonly findings: readonly IAutoMovieGltfInspection.IFinding[];
}
