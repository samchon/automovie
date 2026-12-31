import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/**
 * Decoded mono dialogue audio and precomputed digests shared across multiple
 * line validations or cue uses that reference the same immutable WAVE source
 * at one target sample rate.
 */
export interface IPreparedDialogueAudio {
  /** Native-rate decoded mono WAVE facts and samples. */
  readonly native: AutoMovieIngestAudio.IAsset;

  /** Output-rate decoded mono WAVE asset (same object as `native` when rates match). */
  readonly audio: AutoMovieIngestAudio.IAsset;

  /** SHA-256 digest of native mono IEEE float32 little-endian sample bytes. */
  readonly pcmDigest: string;

  /** Format and requested-rate findings independent of any line receipt. */
  readonly rateFindings: readonly IAutoMovieGltfInspection.IFinding[];
}
