import type { IAutoMovieProductionAudioProbe } from "./IAutoMovieProductionAudioProbe";
import type { IAutoMovieProductionVideoProbe } from "./IAutoMovieProductionVideoProbe";

/** The `kind: "feature"` variant of `IAutoMovieProductionMediaProbe`. */
export interface IAutoMovieProductionMediaProbeFeature {
  /** Parsed feature delivery with both picture and sound tracks. */
  kind: "feature";

  /** Final video track facts. */
  video: IAutoMovieProductionVideoProbe;

  /** Final audio track facts. */
  audio: IAutoMovieProductionAudioProbe;
}
