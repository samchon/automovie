import { IAutoMovieMotion, IAutoMovieVector3 } from "@automovie/interface";

/** A motion clip and its id. */
export interface IIdentifiedClip {
  id: string;
  clip: IAutoMovieMotion;
  velocity: (seconds: number) => IAutoMovieVector3;
}
