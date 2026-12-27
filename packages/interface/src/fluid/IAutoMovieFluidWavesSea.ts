import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** A wind sea drawn from the Phillips spectrum by a seed. */
export interface IAutoMovieFluidWavesSea {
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

  /**
   * How many waves are drawn, at least 1.
   *
   * @minimum 1
   * @multipleOf 1
   */
  count: number;

  /**
   * How pointed the crests are, 0 to 1. Each wave draws the fluid to its crests by this share of its
   * amplitude.
   *
   * A sea whose crests would fold over is given the greatest share that it can have, with a warning.
   *
   * @minimum 0
   * @maximum 1
   */
  choppiness: number;

  /** The seed; equal seeds give equal seas. */
  seed: string;
}
