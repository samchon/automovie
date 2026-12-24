import type { IAutoMovieModelShapePattern } from "./IAutoMovieModelShapePattern";

/**
 * The drawn wood of a plant: limbs that taper and wander, each level borne by the
 * one before. It starts at its origin along `+Y`.
 *
 * The limbs grow by the same rule as those of a `pattern`, whose element here is a
 * round section that runs on from one section to the next as one skin. A limb with
 * another element on each section is a `pattern`.
 *
 * The levels follow ez-tree, whose presets fit them. Their lengths and radii have
 * the preset's own unit, and `height`, `radius` and `width` then give the plant
 * its metres.
 */
export interface IAutoMovieModelShapeGrowth {
  /** Discriminator. */
  type: "growth";

  /**
   * Seed of every draw.
   *
   * @type uint32
   */
  seed: number;

  /**
   * Height of its highest point over its base, metres.
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /**
   * Radius at its base, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * Twice the distance of its farthest point from the axis, metres; as it grew
   * when absent.
   *
   * @exclusiveMinimum 0
   */
  width?: number;

  /**
   * How a limb ends. `fork`, of a broadleaf, carries it on as a limb of the next
   * level. `leader`, of a conifer, runs it out to a point and bears shorter limbs
   * the nearer they stand to it.
   */
  habit: "fork" | "leader";

  /** The trunk, then the limbs each level bears, to the twigs. */
  levels: readonly IAutoMovieModelShapeGrowth.ILevel[];

  /** Turns the limbs toward a direction as they grow. */
  pull?: IAutoMovieModelShapePattern.IPull;
}
export namespace IAutoMovieModelShapeGrowth {
  /** The limbs of one level, drawn round. */
  export interface ILevel extends IAutoMovieModelShapePattern.ILimb {
    /**
     * Flat sides around it. Absent, the fewest within a millimetre of the level's
     * thickest limb, with a multiple of four, so a thin twig gets four.
     *
     * @type uint32
     * @minimum 3
     */
    sides?: number;
  }
}
