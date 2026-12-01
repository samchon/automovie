import { IAutoMovieMotion } from "@automovie/interface";

/** A layered clip and the first and last seconds it covers. */
export interface IClipEnvelope {
  clip: IAutoMovieMotion;
  first: number;
  last: number;
}
