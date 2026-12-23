import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * The drawn wood of a plant: limbs that taper and wander, each level borne by the
 * one before. It starts at its origin along `+Y`.
 *
 * The levels follow ez-tree, whose presets fit them. Their lengths and radii have
 * the preset's own unit, and `height`, `radius` and `width` then give the plant
 * its metres.
 *
 * @todo Waits for the engine's coupling of one joint coordinate to others by a
 *   ratio, a table or a closed loop. Then that coupling, or an element with a
 *   rule of repetition, replaces this type.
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
  pull?: IAutoMovieModelShapeGrowth.IPull;
}
export namespace IAutoMovieModelShapeGrowth {
  /** The limbs of one level. */
  export interface ILevel {
    /**
     * Length, in the preset's unit.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * Radius at the base: the trunk's in the preset's unit, every other level's
     * as a share of what bears it there.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * Share of the radius a `fork` limb loses to its end. A `leader` loses all.
     *
     * @minimum 0
     * @maximum 1
     */
    taper: number;

    /** Most by which each section turns from the one before, degrees. */
    gnarl: number;

    /** Turn about the limb from one section to the next, degrees. */
    twist: number;

    /**
     * Straight sections.
     *
     * @type uint32
     * @minimum 1
     */
    sections: number;

    /**
     * Flat sides around it. Absent, the fewest within a millimetre of the level's
     * thickest limb, with a multiple of four, so a thin twig gets four.
     *
     * @type uint32
     * @minimum 3
     */
    sides?: number;

    /** The next level's limbs on each of these. The last level bears none. */
    bears?: IBearing;
  }

  /** Where a limb bears the next level's. */
  export interface IBearing {
    /**
     * How many.
     *
     * @type uint32
     */
    count: number;

    /**
     * Where along the limb the first may stand, as a share of it.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    start: number;

    /** Angle off the limb, degrees. */
    angle: number;
  }

  /** What turns limbs as they grow, such as light or their weight. */
  export interface IPull {
    /** Toward where, in the part's frame. */
    direction: IAutoMovieVector3;

    /**
     * Turn per section of a limb whose radius is one of the preset's units,
     * degrees; a thinner one turns more. Negative turns away.
     */
    strength: number;
  }
}
