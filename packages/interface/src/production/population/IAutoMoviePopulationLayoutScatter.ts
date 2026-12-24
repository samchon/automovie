import type { IAutoMovieHeightRule } from "../../geometry/surface/IAutoMovieHeightRule";

/** Members strewn evenly over a disk about the anchor. */
export interface IAutoMoviePopulationLayoutScatter {
  /** The members are strewn by the seed. */
  kind: "scatter";

  /**
   * Radius of the disk, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * Seed of this layout, which tells it from another scatter of the same
   * population; the population's own seed when absent.
   *
   * @minimum 0
   * @maximum 9007199254740991
   * @type int64
   */
  seed?: number;

  /**
   * World height of the ground that the disk lies on, by a rule instead of the
   * surfaces of the world. The height of the anchor is added to it.
   */
  ground?: IAutoMovieHeightRule;
}
