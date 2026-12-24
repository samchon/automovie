import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";

/** A WAVE file's declared format and where its samples lie. */
export interface IWaveSource {
  /** What the header declares. */
  readonly format: AutoMovieIngestAudio.IWaveFormat;

  /** Byte offset of the first sample. */
  readonly offset: number;

  /** Samples of each channel. */
  readonly frames: number;
}
