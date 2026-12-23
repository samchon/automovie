import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelBlade } from "./IAutoMovieModelBlade";

/**
 * Many blades of one kind drawn as one part: a tuft's leaves, a flower's rays, a
 * shrub's or a tree's foliage.
 *
 * `place` gives its frame, so no connection places it. Each blade draws its
 * variation from the seed, the part's id and its own number, so copies of the
 * part differ. Blades of another colour are a part of their own.
 *
 * @todo Waits for the engine's coupling of one joint coordinate to others by a
 *   ratio, a table or a closed loop. Then that coupling, or an element with a
 *   rule of repetition, replaces this type.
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
    | IAutoMovieModelShapeFoliage.IRosette
    | IAutoMovieModelShapeFoliage.ITwigs
    | IAutoMovieModelShapeFoliage.ICover;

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

  /**
   * Blades round one axis, each turned by the same divergence from the last, such
   * as the rays of a daisy or the blades of a tuft.
   */
  export interface IRosette {
    /** Discriminator. */
    type: "rosette";

    /** The frame whose `+Y` is the axis and whose `+Z` the first blade leans to. */
    at: IAutoMovieModelAnchor;

    /**
     * How many blades.
     *
     * @type uint32
     * @minimum 1
     */
    count: number;

    /** Turn about the axis from one blade to the next, degrees. */
    divergence: number;

    /** Distance of a base from the axis, metres. */
    radius: ISpread;

    /** Angle of a blade off the axis, degrees: 0 stands upright, 90 lies flat. */
    pitch: ISpread;

    /** Factor on a blade's length and width; 1 when absent. */
    size?: ISpread;
  }

  /** Blades along the last limbs of a `growth`. */
  export interface ITwigs {
    /** Discriminator. */
    type: "twigs";

    /** The `growth` part. */
    part: string;

    /**
     * How many blades each twig bears.
     *
     * @type uint32
     * @minimum 1
     */
    count: number;

    /**
     * Where along a twig the first may stand, as a share of it.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    start: number;

    /** Angle of a blade off the twig, degrees. */
    pitch: number;

    /**
     * Measures the blade in the growth's own unit, the unit of its levels, as an
     * ez-tree preset states `leaves.size`: each blade's length and widths are
     * multiplied by the growth's height over the top it grew to, so the blades
     * keep their size against the limbs. In metres when absent.
     */
    scaled?: boolean;
  }

  /**
   * Blades spread evenly over a part made of convex cells, such as an
   * `ellipsoid`. A face whose plane passes through the part's origin is where the
   * part was cut and bears none.
   */
  export interface ICover {
    /** Discriminator. */
    type: "cover";

    /** The part. */
    part: string;

    /**
     * One-sided area of the blades over the area they stand on.
     *
     * @exclusiveMinimum 0
     */
    index: number;

    /** Angle of a blade off the surface's normal, degrees. */
    pitch: number;
  }

  /** A value that goes from the first blade's to the last one's. */
  export interface ISpread {
    /** The first blade's, the innermost. */
    inner: number;

    /** The last blade's, the outermost. */
    outer: number;
  }

  /** The most by which a blade differs to either side. */
  export interface IVariation {
    /**
     * Share of the length and width.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    size?: number;

    /** Degrees of `bend`. */
    bend?: number;

    /** Degrees off the axis, twig or normal. */
    pitch?: number;

    /** Degrees about it. */
    turn?: number;

    /**
     * Most a blade is darker than the part's colour, as a share of it.
     *
     * @minimum 0
     * @maximum 1
     */
    tone?: number;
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
