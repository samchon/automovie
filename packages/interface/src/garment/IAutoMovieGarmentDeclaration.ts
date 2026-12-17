import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieGarmentClosure } from "./IAutoMovieGarmentClosure";
import type { IAutoMovieGarmentLimit } from "./IAutoMovieGarmentLimit";
import type { IAutoMovieGarmentNotch } from "./IAutoMovieGarmentNotch";
import type { IAutoMovieGarmentSeam } from "./IAutoMovieGarmentSeam";

/**
 * Everything a family states about one garment, as plain data in metres. The
 * garment compiler solves the stated lengths, samples the curves, offsets the
 * cut lines, sews the pieces and settles them on a wearer.
 *
 * Draw each piece in its own chart, with local `+Y` up and the cloth to the
 * left of its stitch loop.
 */
export interface IAutoMovieGarmentDeclaration {
  /** Readable name, such as `trousers`. */
  readonly name: string;

  /** Coordinates the compiler solves for, so that `lengths` and `like` hold. */
  readonly unknowns?: readonly IAutoMovieGarmentDeclaration.IUnknown[];

  /** The flat pieces, in output order. */
  readonly pieces: readonly IAutoMovieGarmentDeclaration.IPiece[];

  /** Stated arc lengths. */
  readonly lengths?: readonly IAutoMovieGarmentDeclaration.ILength[];

  /** Seams between runs, named by piece and run. */
  readonly seams: readonly IAutoMovieGarmentSeam[];

  /** Buttons and zipper teeth that join after sewing. */
  readonly closures?: readonly IAutoMovieGarmentClosure[];

  /** Openings that a body part must pass. */
  readonly passages?: readonly IAutoMovieGarmentDeclaration.IPassage[];

  /** Openings a support bears. */
  readonly holds?: readonly IAutoMovieGarmentDeclaration.IHold[];

  /** Admitted ranges of the family's figures. */
  readonly limits?: readonly IAutoMovieGarmentLimit[];

  /**
   * Areal density of the cloth in kg/m², or `null` for pieces that are cut and
   * never sewn.
   */
  readonly density: number | null;

  /**
   * Largest distance between neighbouring vertices along the sewn outlines.
   * Edges inside a piece reach up to 1.43 times as far. Absent keeps only the
   * vertices that the outlines and seams need.
   *
   * @exclusiveMinimum 0
   */
  readonly spacing?: number;
}
export namespace IAutoMovieGarmentDeclaration {
  /** A figure, or a figure plus a share of each named unknown. */
  export type Coordinate =
    | number
    | { readonly at: number; readonly plus: Readonly<Record<string, number>> };

  /** A point of a piece's chart. */
  export interface IPoint {
    readonly x: Coordinate;
    readonly y: Coordinate;
  }

  /** A positive length in metres that the compiler solves. */
  export interface IUnknown {
    /** @minLength 1 */
    readonly id: string;

    /**
     * The solution must be smaller than this.
     *
     * @exclusiveMinimum 0
     */
    readonly below: number;
  }

  /** One flat piece of cloth. */
  export interface IPiece {
    /** @minLength 1 */
    readonly id: string;

    /** Nonzero warp direction in the piece's chart. */
    readonly grain: IAutoMovieVector2;

    /**
     * The stitch loop, counterclockwise. Each run starts where the previous one
     * ends, and the last run ends at the first one's start.
     *
     * @minItems 2
     */
    readonly runs: readonly IRun[];

    /**
     * Cut the whole piece as its image in the chart's `Y` axis. Its runs then go
     * the other way and keep their names and notches.
     */
    readonly mirror?: boolean;

    /** Folds sewn closed. Their cloth stays in the garment. */
    readonly darts?: readonly IDart[];

    /** Where the flat piece stands before it is sewn. Required to wear the cut. */
    readonly placement?: IPlacement;
  }

  /** One named stretch of a stitch loop, from its start to the next run's. */
  export interface IRun {
    /** @minLength 1 */
    readonly id: string;

    readonly from: IPoint;

    /** Corners of a straight run between its ends. */
    readonly through?: readonly IPoint[];

    /**
     * Control point of a quadratic Bezier between the ends, or both control
     * points of a cubic one.
     */
    readonly bend?: IPoint | readonly [IPoint, IPoint];

    /**
     * Equal steps of a run without corners, in the curve's own parameter.
     * Defaults to one for a straight run. Required with `bend`.
     *
     * @type uint32
     * @minimum 1
     */
    readonly segments?: number;

    /**
     * Lay another run's reflected image between these ends instead, from its
     * start to its end. Both chords must be equally long, which adds one
     * equation for the unknowns.
     */
    readonly like?: ILikeness;

    /**
     * Outward distance from the stitch line to the cut line.
     *
     * @minimum 0
     */
    readonly allowance: number;

    /**
     * Name of the opening this run bounds. Absent requires a seam.
     *
     * @minLength 1
     */
    readonly opening?: string;

    /** Marks by arc length from the start, before any mirror. */
    readonly notches?: readonly IAutoMovieGarmentNotch[];
  }

  /**
   * A run whose reflected image another run takes, as a sleeve cap takes its
   * armhole, so that every stitch interval of the two is equal.
   */
  export interface ILikeness {
    readonly piece: string;

    /** A run without `like` of its own. */
    readonly run: string;

    /** Refuse an image that leaves the rectangle between its two ends. */
    readonly within?: boolean;
  }

  /**
   * A straight fold that takes up cloth on one level run. Its axis stands along
   * `Y`, so both legs are equally long.
   */
  export interface IDart {
    readonly run: string;

    /** The axis in the chart's `X`. */
    readonly axis: number;

    /**
     * Width taken up between the legs at the run.
     *
     * @exclusiveMinimum 0
     */
    readonly intake: number;

    /**
     * Distance from the run to the apex, into the piece.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;
  }

  /**
   * Placement of a flat piece relative to the centre of the held opening, `+X`
   * toward the wearer's left, `+Y` up and `+Z` forward. Place front pieces
   * before the body and back pieces behind it, clear of each other and of the
   * body. Each piece's outer side is the side from which its loop runs
   * counterclockwise.
   */
  export interface IPlacement {
    /**
     * Point of the chart that lands on `translation`, before any mirror.
     * Defaults to the chart's origin.
     */
    readonly pivot?: IPoint;

    /** The pivot's place in the garment's frame. */
    readonly translation: IAutoMovieVector3;

    /**
     * Turn about the pivot in degrees, by `y` about the garment's `Y` axis
     * first and then by `z` about its `Z` axis. Without a turn the outer side
     * faces `+Z`.
     */
    readonly turn?: { readonly y?: number; readonly z?: number };
  }

  /** Runs of one piece that have a stated arc length together. */
  export interface ILength {
    readonly piece: string;

    /** @minItems 1 */
    readonly runs: readonly string[];

    /**
     * Sum of the sampled runs.
     *
     * @exclusiveMinimum 0
     */
    readonly equals: number;
  }

  /** A round section that must pass an opening of the sewn garment. */
  export interface IPassage {
    readonly opening: string;

    /**
     * Circumference of the section.
     *
     * @exclusiveMinimum 0
     */
    readonly girth: number;
  }

  /** An opening held at its level on the support. */
  export interface IHold {
    readonly opening: string;

    /**
     * Depth of the cloth held with the opening, such as a cut-on waistband.
     * Absent holds only the rim.
     *
     * @minimum 0
     */
    readonly depth?: number;
  }
}
