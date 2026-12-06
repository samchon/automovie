import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IPrepareWalkFacingShareWay {
  to: IAutoMovieVector3;
  via?: readonly IAutoMovieVector3[];
}
