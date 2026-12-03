import { IAutoMovieMotion } from "@automovie/interface";

/** A motion clip and its id. */
export interface IIdentifiedClip {
  id: string;
  clip: IAutoMovieMotion;
}
