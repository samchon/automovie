import type { IAutoMovieProductionSoundEvidence } from "./IAutoMovieProductionSoundEvidence";

/** The `kind: "sound-evidence"` variant of `IAutoMovieProductionMediaProbe`. */
export interface IAutoMovieProductionMediaProbeSoundEvidence {
  /** Parsed deterministic sound evidence JSON. */
  kind: "sound-evidence";

  /**
   * Complete evidence bound to the current plan, PCM analysis, and audio
   * bytes.
   */
  evidence: IAutoMovieProductionSoundEvidence;
}
