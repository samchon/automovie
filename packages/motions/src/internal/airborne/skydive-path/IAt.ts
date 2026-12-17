import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Phase as SkydivePathPhase } from "./Phase";

/**
 * One instant of the path.
 */
export interface IAt {
  /**
   * The hips, world metres.
   */
  hips: IAutoMovieVector3;

  /**
   * The heading, degrees.
   */
  heading: number;

  /**
   * The phase.
   */
  phase: SkydivePathPhase;

  /**
   * The ratio through it, 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  ratio: number;
}
