import type { IAutoMovieModelBlade } from "./IAutoMovieModelBlade";
import type { IAutoMovieModelShapePattern } from "./IAutoMovieModelShapePattern";

/**
 * Many blades of one kind drawn as one part: a tuft's leaves, a flower's rays, a
 * shrub's or a tree's foliage.
 *
 * The blades are scattered by the same rule as the copies of a `pattern`. A blade
 * is an element that can bend, shade the ones below it and turn on a stem; every
 * other element is scattered by a `pattern`.
 *
 * `place` gives its frame, so no connection places it. Each blade draws its
 * variation from the seed, the part's id and its own number, so copies of the
 * part differ. Blades of another colour are a part of their own.
 */
export interface IAutoMovieModelShapeFoliage {
  /** Discriminator. */
  type: "foliage";

  /**
   * Seed of the arrangement and the variation.
   *
   * @type uint32
   */
  seed: number;

  /** The blade before it varies. */
  blade: IAutoMovieModelBlade;

  /** Where the blades stand. */
  place:
    | IAutoMovieModelShapePattern.IRosette
    | IAutoMovieModelShapeFoliage.ITwigs
    | IAutoMovieModelShapePattern.ICover;

  /** Most by which one blade differs from `blade`; nothing when absent. */
  vary?: IAutoMovieModelShapeFoliage.IVariation;

  /**
   * Darkens each blade by the share of light from straight above that the blades
   * over it take. Absent draws all of them fully lit.
   */
  shade?: IAutoMovieModelShapeFoliage.IShade;

  /**
   * The stem each blade turns on in the wind, which is not drawn. The compiler
   * adds the blade's area and publishes the beam as the model's `stems`. Absent,
   * the blades keep still.
   */
  stem?: IAutoMovieModelShapeFoliage.IStem;
}
export namespace IAutoMovieModelShapeFoliage {
  /**
   * A blade's stem as a tapered beam: the measures and the material that no
   * drawn shape gives, each from a measurement of the species.
   */
  export interface IStem {
    /**
     * Metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * The radius at its base, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * The radius where it meets the blade, metres; `radius` when absent.
     *
     * @exclusiveMinimum 0
     */
    tip?: number;

    /**
     * Young's modulus, pascals.
     *
     * @exclusiveMinimum 0
     */
    stiffness: number;

    /**
     * Kilograms per cubic metre.
     *
     * @exclusiveMinimum 0
     */
    density: number;

    /**
     * The damping ratio of the leaf's turn on it.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    damping: number;
  }

  /** Blades along the last limbs of a part that grew. */
  export interface ITwigs extends IAutoMovieModelShapePattern.ITwigs {
    /**
     * Measures the blade in the growth's own unit, the unit of its levels, as an
     * ez-tree preset states `leaves.size`: each blade's length and widths are
     * multiplied by the growth's height over the top it grew to, so the blades
     * keep their size against the limbs. In metres when absent.
     */
    scaled?: boolean;
  }

  /** The most by which a blade differs to either side. */
  export interface IVariation extends IAutoMovieModelShapePattern.IVariation {
    /** Degrees of `bend`. */
    bend?: number;
  }

  /** How the light among the blades is worked out. */
  export interface IShade {
    /**
     * Side of the square columns the blades' area is averaged over, metres.
     *
     * @exclusiveMinimum 0
     */
    cell: number;
  }
}
