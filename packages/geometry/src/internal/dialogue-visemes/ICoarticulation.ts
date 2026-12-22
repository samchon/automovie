import type { AutoMovieViseme } from "@automovie/interface";

export interface ICoarticulation {
  /**
   * Time constant of every viseme's dominance function, seconds.
   */
  timeConstantSeconds: number;

  /**
   * Dominance magnitude of each viseme; absent visemes take `defaultMagnitude`.
   */
  magnitude: Readonly<Partial<Record<AutoMovieViseme, number>>>;

  /**
   * Dominance magnitude of a viseme `magnitude` does not list.
   */
  defaultMagnitude: number;

  /**
   * How many time constants after a sound begins, and before it ends, the mouth
   * holds its viseme in full. A shorter sound peaks at its centre alone.
   */
  settlingTimeConstants: number;
}
