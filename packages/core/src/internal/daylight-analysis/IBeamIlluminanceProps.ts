import {
  IAutoMovieVector3,
  type IAutoMovieAnalysisSolid,
} from "@automovie/interface";

export interface IBeamIlluminanceProps {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  sun: IAutoMovieVector3;
  illuminance: number;
  solids: readonly IAutoMovieAnalysisSolid[];
}
