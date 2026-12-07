import {
  IAutoMovieEnvironmentInstant,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IAnalyzeDaylightResolved {
  instant: IAutoMovieEnvironmentInstant | null;
  normal: IAutoMovieVector3;
  axisU: IAutoMovieVector3;
  axisV: IAutoMovieVector3;
}
