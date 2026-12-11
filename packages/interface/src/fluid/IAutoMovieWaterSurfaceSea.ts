import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** A wind sea drawn from the Phillips spectrum by a seed. */
export interface IAutoMovieWaterSurfaceSea {
  /** Selects a wind sea. */
  type: "sea";

  /** The still surface's height, world metres. */
  level: number;

  /** The wind that raised it, world metres per second. */
  wind: IAutoMovieVector3;

  /**
   * The shortest wave drawn, metres, positive.
   *
   * @exclusiveMinimum 0
   */
  shortest: number;

  /** How many waves are drawn, at least 1; 64 when absent. */
  count?: number;

  /** How pointed the crests are, 0 to 1; 0.5 when absent. */
  choppiness?: number;

  /** The seed; equal seeds give equal seas. */
  seed: string;
}
