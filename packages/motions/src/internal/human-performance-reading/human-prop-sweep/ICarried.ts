import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { prepareHumanPerformanceProjectileRoot } from "../prepareHumanPerformanceProjectileRoot";

/**
 * A grip that carries a prop over a sweep.
 */
export interface ICarried {
  /**
   * The grip.
   */
  grip: IAutoMovieMotionHumanPerformanceState.IGrip;

  /**
   * How far its holder reaches, metres.
   */
  reach: number;

  /**
   * Where its holder's root stands at a film second.
   */
  root: ReturnType<typeof prepareHumanPerformanceProjectileRoot>;
}
