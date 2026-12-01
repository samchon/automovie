import type { IAutoMovieProductionAudioProbe } from "./IAutoMovieProductionAudioProbe";
import type { IAutoMovieProductionMediaProbeFeature } from "./IAutoMovieProductionMediaProbeFeature";
import type { IAutoMovieProductionMediaProbePng } from "./IAutoMovieProductionMediaProbePng";
import type { IAutoMovieProductionMediaProbeSemanticMask } from "./IAutoMovieProductionMediaProbeSemanticMask";
import type { IAutoMovieProductionMediaProbeSoundEvidence } from "./IAutoMovieProductionMediaProbeSoundEvidence";
import type { IAutoMovieProductionMediaProbeWebvtt } from "./IAutoMovieProductionMediaProbeWebvtt";
import type { IAutoMovieProductionVideoProbe } from "./IAutoMovieProductionVideoProbe";

/** Parser-derived metadata for one renderer-owned output file. */
export type IAutoMovieProductionMediaProbe =
  | IAutoMovieProductionMediaProbePng
  | IAutoMovieProductionVideoProbe
  | IAutoMovieProductionAudioProbe
  | IAutoMovieProductionMediaProbeFeature
  | IAutoMovieProductionMediaProbeWebvtt
  | IAutoMovieProductionMediaProbeSoundEvidence
  | IAutoMovieProductionMediaProbeSemanticMask;
