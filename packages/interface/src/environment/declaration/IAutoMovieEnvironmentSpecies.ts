import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/** One kind of plant in a planting. All its plants share one model. */
export interface IAutoMovieEnvironmentSpecies {
  /** Id, unique in its planting. */
  id: string;

  /** The plant, its stem's foot at the origin. */
  model: IAutoMovieEnvironmentModelSource;

  /**
   * Its share of the plants beside the other species' weights; 1 when absent.
   *
   * @exclusiveMinimum 0
   */
  weight?: number;

  /**
   * Radius of the stem at the ground as it stands, metres, which keeps off what
   * the planting avoids.
   *
   * @minimum 0
   */
  stem: number;

  /**
   * Size over the model's; 1 when absent.
   *
   * @exclusiveMinimum 0
   */
  scale?: number;
}
