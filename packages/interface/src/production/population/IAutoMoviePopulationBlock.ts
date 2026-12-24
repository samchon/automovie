import type { IAutoMoviePopulationLayout } from "./IAutoMoviePopulationLayout";

/**
 * Some members of a population in a layout of their own, so a hollow square, a
 * battalion of companies or a car park of rows is one population.
 *
 * The layout lays them as it would lay a whole population. They are then turned
 * by `facing` and moved by `offset` in the frame of the population. The members
 * of an explicit layout take the place stated for the slot within the block, and
 * their other properties by the variation.
 */
export interface IAutoMoviePopulationBlock {
  /** Layout of the block. */
  layout: IAutoMoviePopulationLayout;

  /**
   * How many members it holds.
   *
   * @minimum 1
   * @multipleOf 1
   */
  count: number;

  /** Origin of the block in the frame of the population; its origin when absent. */
  offset?: IAutoMoviePopulationBlock.IOffset;

  /** Heading of the block in that frame, degrees; 0 when absent. */
  facing?: number;

  /**
   * Seed of its places; the population's own when absent.
   *
   * @multipleOf 1
   */
  seed?: number;
}

/** Named shapes of `IAutoMoviePopulationBlock`. */
export namespace IAutoMoviePopulationBlock {
  /** The `offset` of `IAutoMoviePopulationBlock`. */
  export interface IOffset {
    /** Metres along the X axis of the population's frame. */
    x: number;

    /** Metres along the Z axis of the population's frame. */
    z: number;
  }
}
