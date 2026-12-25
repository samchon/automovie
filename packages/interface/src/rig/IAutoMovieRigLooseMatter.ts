import type { IAutoMovieRigSiteOnLoose } from "./IAutoMovieRigSiteOnLoose";

/** What every loose part made of points states. */
export interface IAutoMovieRigLooseMatter {
  /** Id among links, sites and loose parts. */
  readonly id: string;

  /**
   * Its points where nothing strains it, as x, y, z in turn, metres, in the frame of
   * the root link. For a sheet that states `flat` they are only where it begins.
   */
  readonly rest: Float64Array;

  /**
   * Where its points begin, as `rest` states them, when that is not its shape without
   * strain, such as a coat that is laid around its wearer. Absent, they begin at `rest`.
   */
  readonly begin?: Float64Array;

  /**
   * Points that stay fixed to a link. With an empty list the part goes free where it is
   * simulated, and with the root anywhere else.
   */
  readonly fixed: readonly IAutoMovieRigLooseMatter.IFixed[];

  /** Id of a material of the rig. */
  readonly material: string;

  /**
   * Ids of the parts of the model that it is, such as the bars that draw one rope. They are
   * hidden while its points are drawn. Absent, the one that has its id.
   */
  readonly parts?: readonly string[];

  /** Parts of the model that lie on it, such as a pendant or a badge. Absent, none. */
  readonly carries?: readonly IAutoMovieRigLooseMatter.ICarried[];

  /**
   * Share of a remaining speed that is lost in a second by its own damping.
   * Absent, it is unknown.
   *
   * @minimum 0
   */
  readonly damping?: number;

  /**
   * Seconds by which its farthest points come behind what carries it, while no simulation
   * is asked for. Nearer points lag less. Absent, it follows from its length, its weight
   * and its bending, as that of a pendulum.
   *
   * @exclusiveMinimum 0
   */
  readonly lag?: number;

  /**
   * Seconds by which its stress runs ahead of its strain, as in a Kelvin-Voigt
   * solid: a strain `e` that changes at the rate `e'` is answered like
   * `e + retardation · e'` at rest. It slows a change of shape in proportion to
   * the stiffness, while `damping` takes a share of every speed. Both count.
   * Absent, none.
   *
   * @minimum 0
   */
  readonly retardation?: number;

  /**
   * Push of a stream that meets it squarely, as a multiple of `½ density speed² area`. The
   * area of a sheet is its own, that of a cord its length times its thickness, twice its
   * `radius`, and that of a volume each outer face, which bears half of the push on the side
   * that meets the stream and half on the other. A cord has about 1, and a flat strip across the
   * stream up to 2. Absent, a published number counts, and the report names it.
   *
   * @minimum 0
   */
  readonly face?: number;

  /**
   * Strain beyond which it keeps part of a new shape. Absent, it always returns
   * to its rest shape.
   *
   * @exclusiveMinimum 0
   */
  readonly yields?: number;

  /**
   * Strain beyond which it parts. Absent, it never parts.
   *
   * @exclusiveMinimum 0
   */
  readonly breaks?: number;

  /** Lines on which it parts sooner, such as a perforation. Absent, none. */
  readonly weaker?: readonly IAutoMovieRigLooseMatter.IWeaker[];
}
export namespace IAutoMovieRigLooseMatter {
  /**
   * A part of the model that follows some points as a site on them does. It keeps the place
   * and the attitude that it has beside them at rest.
   */
  export interface ICarried {
    /** Id of the part of the model. */
    readonly part: string;

    /**
     * The points that carry it with their weights, which sum to 1.
     *
     * @minItems 1
     */
    readonly points: readonly IAutoMovieRigSiteOnLoose.IPoint[];

    /**
     * Its mass, kilograms. It counts at the points that carry it, beside the matter.
     * Absent, it weighs nothing by itself.
     *
     * @exclusiveMinimum 0
     */
    readonly mass?: number;

    /**
     * Metres by which it keeps other things away from the points that carry it, such as
     * half of its thickness. Absent, the matter alone touches there.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Whether it bends with the matter, as a print or the twine of a net does. Each of its
     * vertices then follows the place of the matter that is nearest to it at rest, in place
     * of the whole part following `points`. Absent, it stays stiff, as a badge does.
     */
    readonly bends?: true;
  }

  /** Joined points on which the matter is weaker. */
  export interface IWeaker {
    /**
     * Numbers of the points. What joins two cells there and has all its points in this
     * list belongs to the line: a point of a cord, a side of a sheet, a face of a volume.
     */
    readonly points: Uint32Array;

    /**
     * Strain of the cells beside it beyond which it parts there.
     *
     * @exclusiveMinimum 0
     */
    readonly breaks: number;
  }

  /** Some points and the link that carries them. */
  export interface IFixed {
    /** The link. */
    readonly link: string;

    /** Numbers of the points. */
    readonly points: Uint32Array;

    /**
     * Where the link holds the points, as x, y, z in turn, metres, in the frame of the
     * link. Absent, it holds them where `rest` puts them while every coordinate of the rig
     * is at rest.
     */
    readonly at?: Float64Array;
  }
}
