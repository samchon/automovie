import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAt as ISkydivePathAt } from "./IAt";

/**
 * The path.
 */
export interface IPath {
  /**
   * The opening's start, the deployment.
   */
  deploy: number;

  /**
   * The canopy's full inflation.
   */
  open: number;

  /**
   * The flare's start.
   */
  flare: number;

  /**
   * The touchdown.
   */
  touchdown: number;

  /**
   * The touchdown's horizontal velocity, metres per second.
   */
  landing: IAutoMovieVector3;

  /**
   * The path at a time, clamped to the flight.
   */
  at(t: number): ISkydivePathAt;
}
