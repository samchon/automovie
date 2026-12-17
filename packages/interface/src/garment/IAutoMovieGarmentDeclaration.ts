import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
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
   * Largest distance between neighbouring vertices of the sewn mesh. Absent
   * keeps only the vertices that the outlines and seams need.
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

    /** Control point of a quadratic Bezier between the ends. */
    readonly bend?: IPoint;

    /**
     * Equal steps of a run without corners, in the curve's own parameter.
     * Defaults to one for a straight run. Required with `bend`.
     *
     * @type uint32
     * @minimum 1
     */
    readonly segments?: number;

    /**
     * Lay another run's image between these ends instead, in the same
     * direction. Both chords must be equally long, which adds one equation for
     * the unknowns.
     */
    readonly like?: IRunReference;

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

  /** Names a run of a piece. */
  export interface IRunReference {
    readonly piece: string;
    readonly run: string;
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
    /** The chart's origin in the garment's frame. */
    readonly translation: IAutoMovieVector3;

    /** Carries the chart's axes, with `+Z` outward, into the garment's frame. */
    readonly rotation: IAutoMovieQuaternion;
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
