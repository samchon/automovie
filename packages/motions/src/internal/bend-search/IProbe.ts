import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A swivel the fits are checked at, and the turn asked there. */
export interface IProbe {
  swivel: number;
  turn: IAutoMovieQuaternion;
}
