import type { IAutoMovieProductionAudioProcessing } from "../production/IAutoMovieProductionAudioProcessing";
import type { IAutoMovieProductionWaveSourceFormat } from "../production/IAutoMovieProductionWaveSourceFormat";
import type { IAutoMovieProductionAudioAssetIdentityBase } from "./IAutoMovieProductionAudioAssetIdentityBase";

/**
 * Source-format or placeholder provenance of one audio asset a render plan
 * references.
 *
 * The `wave` arm carries the decoder's source format and processing record
 * unchanged, and `normalizeAudioAssets` refuses it when either contradicts the
 * record's own rate and channel count. The `placeholder-audio-stem` arm names a
 * deterministic guide stem in the sound plan's 48 kHz stereo format and carries
 * no WAVE facts, so a stem cannot pose as a decoded source.
 */
export type IAutoMovieProductionAudioAssetIdentity =
  IAutoMovieProductionAudioAssetIdentityBase &
    (
      | IAutoMovieProductionAudioAssetIdentity.IPlaceholderStem
      | IAutoMovieProductionAudioAssetIdentity.IWaveSource
    );

/** Placeholder and WAVE sources of an audio asset identity. */
export namespace IAutoMovieProductionAudioAssetIdentity {
  /** A guide stem in the sound plan's 48 kHz stereo format, no WAVE facts. */
  export interface IPlaceholderStem {
    /** A deterministic guide stem with no decoded source. */
    kind: "placeholder-audio-stem";
  }

  /** A decoded WAVE source with its format and processing records. */
  export interface IWaveSource {
    /** A decoded RIFF/WAVE source. */
    kind: "wave";
    /** The WAVE declaration the decoder read, before processing. */
    sourceFormat: IAutoMovieProductionWaveSourceFormat;
    /** The conversion the decoder applied to produce mixer input. */
    processing: IAutoMovieProductionAudioProcessing;
  }
}
