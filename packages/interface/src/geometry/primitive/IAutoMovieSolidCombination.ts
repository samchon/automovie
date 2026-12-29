import type { IAutoMovieCompilerRegistry } from "../../compiler/IAutoMovieCompilerRegistry";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMesh } from "../../model/IAutoMovieMesh";
import type { IAutoMovieModelReader } from "../../model/IAutoMovieModelReader";
import type { AutoMovieVector3Tuple } from "./AutoMovieVector3Tuple";

/**
 * Combine closed solids in one model frame.
 *
 * Each operation takes the closure of the interior of its set result.
 * Contact alone contributes no volume. Internal coincident faces disappear.
 * An empty result or a boundary that cannot be certified returns the separate
 * operands with findings.
 */
export interface IAutoMovieSolidCombination {
  /** Literal names shared by references in the term and faces in the result. */
  readonly operands: Readonly<Record<string, IAutoMovieSolidCombination.Operand>>;

  /** Ordered operations on the named solids. */
  readonly term: IAutoMovieSolidCombination.Term;

  /**
   * Maximum deviation of the drawing from the analytic boundary in metres.
   * This distance never decides contact or membership.
   *
   * @exclusiveMinimum 0
   */
  readonly deviation: number;

  /** Require one connected solid when true. Omission or false permits several. */
  readonly single?: boolean;

  /**
   * Hollow the joined exterior once. Omission keeps the solid result.
   * Only a union of boxes that fills one cuboid supports this offset.
   * An unsupported boundary or invalid wall returns the original operands with findings.
   */
  readonly wall?: IAutoMovieSolidCombination.IWall;
}

/** Inputs, measurements and prepared queries for a solid combination. */
export declare namespace IAutoMovieSolidCombination {
  /** Model-local [X, Y, Z] coordinates in metres. */
  export type Point = Readonly<AutoMovieVector3Tuple>;

  export type Operand = IBox | ICylinder | IMesh;

  /** Axis-aligned solid with min strictly below max on each axis. */
  export interface IBox {
    readonly type: "box";
    readonly min: Point;
    readonly max: Point;
  }

  /** Right circular cylinder centred halfway between its end planes. */
  export interface ICylinder {
    readonly type: "cylinder";
    readonly axis: "x" | "y" | "z";
    readonly center: Point;

    /**
     * Outer radius in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /**
     * Full axial length in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;
  }

  /** An open mesh or one with no certified solid interpretation stays separate with a finding. */
  export interface IMesh {
    readonly type: "mesh";
    readonly mesh: IAutoMovieMesh;
  }

  export type Term = IOperand | IUnion | IIntersection | IDifference;

  /** Reference to one literal key in the operand map. */
  export interface IOperand {
    readonly type: "operand";
    readonly name: string;
  }

  export interface IUnion {
    readonly type: "union";
    /** @minItems 2 */
    readonly children: readonly Term[];
  }

  export interface IIntersection {
    readonly type: "intersection";
    /** @minItems 2 */
    readonly children: readonly Term[];
  }

  export interface IDifference {
    readonly type: "difference";

    /**
     * Keep the first child and cut away all subsequent children.
     *
     * @minItems 2
     */
    readonly children: readonly Term[];
  }

  /** Offset the closed faces inward to leave one cavity across the joins. */
  export interface IWall {
    /**
     * Wall thickness in metres. The cavity and the remaining wall must both have positive volume.
     *
     * @exclusiveMinimum 0
     */
    readonly thickness: number;

    /**
     * Open the entire outer plane identified by each exposed face, including
     * coplanar patches of other operands. Leave a rim where the wall meets
     * the opening. Each named face must own positive exterior area before
     * hollowing. The first operand in union order owns a coincident patch.
     * Omission or an empty list keeps the cavity closed.
     */
    readonly open?: readonly IFace[];
  }

  /** A source face identified within one operand. */
  export interface IFace {
    /** Literal key in the operand map, including for faces exposed by a cut. */
    readonly operand: string;

    /**
     * Box faces use x-, x+, y-, y+, z-, z+ by outward normal. Cylinder faces
     * use start, end and wall, with start at the lower axial coordinate.
     * A mesh face uses its zero-based source triangle number in decimal.
     */
    readonly face: string;
  }

  /**
   * Source of consecutive drawing triangles on one trimmed face.
   * Rim triangles keep their exterior owner. An inner triangle inherits
   * the exterior face onto which it projects along the face normal.
   */
  export interface IRange extends IFace {
    /**
     * Zero-based triangle ordinal. Triangle i begins at index or vertex 3i.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly first: number;

    /**
     * Number of triangles in this range.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;
  }

  /** Measurements of the combined solid and a drawing of its boundary. */
  export interface IResult {
    /** Model-local drawing in metres at the requested deviation. */
    readonly mesh: IAutoMovieMesh;

    /** Ordered source ranges covering every drawing triangle exactly once. */
    readonly ranges: readonly IRange[];

    /**
     * Volume of the solid in cubic metres, counting each occupied region once.
     *
     * @exclusiveMinimum 0
     */
    readonly volume: number;

    /**
     * Number of connected solid components.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly components: number;

    /**
     * Sum of the genera of the closed boundary surfaces.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly handles: number;
  }

  /** A prepared reader owns a snapshot that survives later edits to the input. */
  export interface IReader {
    /** The same measurements, drawing and source ranges as a direct combination. */
    readonly result: IResult;

    /** Includes retained cut faces and excludes cancelled faces outside the occupied closure. */
    contains(point: Point): boolean;
  }

  /** Original solids available for inspection when the combination fails. */
  export interface ISeparate {
    readonly operands: IAutoMovieSolidCombination["operands"];
  }

  /** A failed preparation carries the separate operands and grants no reader. */
  export type IAnswer<T = IResult> = IAutoMovieResult<
    T,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    ISeparate
  >;
}
