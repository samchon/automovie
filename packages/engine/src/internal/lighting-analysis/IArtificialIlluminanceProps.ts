import type {
  IAutoMovieAnalysisLuminaire,
  IAutoMovieAnalysisSolid,
  IAutoMovieAnalysisWarning,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One illuminance sample and the scene it is lit by. */
export interface IArtificialIlluminanceProps {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  luminaires: readonly IAutoMovieAnalysisLuminaire[];
  solids: readonly IAutoMovieAnalysisSolid[];
  warnings: IAutoMovieAnalysisWarning[];
  coincident: Set<string>;
}
