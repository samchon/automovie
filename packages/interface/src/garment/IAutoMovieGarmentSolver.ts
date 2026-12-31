import type { IAutoMovieArchetypeError } from "../errors/IAutoMovieArchetypeError";
import type { IAutoMovieGeometryError } from "../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieGarmentCut } from "./IAutoMovieGarmentCut";
import type { IAutoMovieGarmentFabric } from "./IAutoMovieGarmentFabric";
import type { IAutoMovieGarmentSupport } from "./IAutoMovieGarmentSupport";

/** Physical operations supplied to dressing queries by the compiler. */
export interface IAutoMovieGarmentSolver {
  /**
   * Settle the pieces on their wearer.
   *
   * A garment that does not fit has its best places beside what is wrong with it. `null` is
   * left for one that is only cut and not sewn.
   */
  wear(
    cut: IAutoMovieGarmentCut,
    support: IAutoMovieGarmentSolver.IWearSupport,
    left: IAutoMovieVector3,
    under: readonly IAutoMovieGarmentSolver.IObstacle[],
  ): IAutoMovieResult<IAutoMovieGarmentSolver.IWorn, IAutoMovieArchetypeError, IAutoMovieGarmentSolver.IWorn | null>;

  /** Prepare a stationary wearer and lower layers for a particle pose check. */
  prepareClearance(props: {
    support: Pick<IAutoMovieGarmentSupport, "wearer" | "fabric" | "clearance">;
    under: readonly IAutoMovieGarmentSolver.IObstacle[];
    indices: readonly number[];
    count: number;
    /** The checked cloth. Absent: every face has the support fabric's thickness. */
    thickness?: IAutoMovieGarmentSolver.IThickness;
  }): IAutoMovieResult<(
    pose: Float64Array,
  ) => readonly IAutoMovieGeometryError[] | null, IAutoMovieGeometryError, null>;

  /**
   * Prepare a surface in one pose for the measurement of how cloths lie on it.
   * With no thickness on either surface, measure their middle surfaces.
   * Each supplied thickness takes half its local value off the signed
   * distance before the least gap and its position are selected.
   *
   * @returns Of a cloth, the least distance in metres, negative as deep as the two cross or
   *   as the cloth lies inside a solid, and where on the cloth that is.
   */
  prepareGap(props: {
    inner: IAutoMovieGarmentSolver.ISurface;
    /** The surface beneath encloses a body, as a skin does. */
    solid: boolean;
  }): (
    cloth: IAutoMovieGarmentSolver.ISurface,
  ) => { distance: number; at: IAutoMovieVector3 };

  /**
   * Prepare the neutral skin that carries sewn garments into its poses.
   *
   * @param skin Copies of a vertex along a seam count as one only where the indices name the
   *   same row.
   */
  prepareCarrying(
    skin: IAutoMovieGarmentSolver.ISurface,
  ): IAutoMovieResult<IAutoMovieGarmentSolver.ICarrier, IAutoMovieGeometryError, null>;
}

export namespace IAutoMovieGarmentSolver {
  /** The stationary surface used to settle cloth, possibly coarser than the drawn skin. */
  export interface IWearSupport extends IAutoMovieGarmentSupport {
    /**
     * Maximum distance in metres from the drawn skin to this support.
     * Already included in `clearance`. Each face keeps the greater of
     * `clearance` and its own half thickness plus this distance. This
     * allowance applies only to the support, never between garments.
     * Absent for the drawn skin itself, where the distance is zero.
     *
     * @minimum 0
     */
    readonly deviation?: number;
  }

  /** Full thicknesses of a cloth, in metres. */
  export interface IThickness {
    /**
     * Thickness of one ply of the support fabric.
     *
     * @exclusiveMinimum 0
     */
    readonly base: number;

    /**
     * Full thickness per triangle in the original order of the index triples.
     * Each face uses its panel's fabric and the mean ply count of its three
     * draw corners, even after sewing joins particles. Absent: every face
     * has the base thickness. Empty only for a surface without faces.
     */
    readonly faces?: ArrayLike<number>;

    /**
     * Mean ply count at the three draw corners of each triangle, in index
     * order. Absent for a single ply. The thickness in `faces` already
     * includes this factor, even when panels use different fabrics.
     */
    readonly stacks?: Float64Array;
  }

  /** A garment on its wearer. */
  export interface IWorn {
    /** `XYZ` metres in the order of the sewn particles. */
    readonly positions: Float64Array;

    /** Largest extension per metre of flat cloth in any direction. */
    readonly extension: number;
  }

  /**
   * Callable garment binding returned by {@link ICarrier.bind} that maps a posed skin
   * and lower garment layers to settled garment vertex positions in XYZ metres.
   */
  export type IBound = (
    skin: ArrayLike<number>,
    under: readonly ArrayLike<number>[],
    unturned?: (face: number) => void,
    pierced?: (face: number, other: number) => void,
    unresolved?: (movement: number, tolerance: number) => void,
  ) => Float64Array;

  /** A skin with the garments that it carries. */
  export interface ICarrier {
    /**
     * Bind a garment as it is worn on the neutral skin.
     *
     * When skin support succeeds but recoverable sheet errors occur, returns a failed
     * result carrying the usable fallback {@link IBound} beside those diagnostics. Returns
     * `value: null` when the skin cannot support the garment.
     *
     * @returns Reads the garment on the supplied skin pose in XYZ metres, in neutral vertex
     *   order, over the garments beneath it in the order of `under`.
     *   It keeps its place on the skin, gives until its edges have their
     *   length again, and lies clear of what is beneath. It depends on no earlier pose.
     *   The first optional callback receives each original skin triangle whose pose and
     *   neighbours leave its rotation undetermined. Its offset stays in the rest frame.
     *   The second receives each pair of the garment's own triangles that still pierce each other.
     *   If settling ends before reaching the requested tolerance, the third receives the
     *   remaining movement and the tolerance, both in metres. A stitched pair that still
     *   misses its length counts as movement that remains, also where both ends are held.
     */
    readonly bind: (
      cloth: IAutoMovieGarmentSolver.ICarried,
    ) => IAutoMovieResult<
      IAutoMovieGarmentSolver.IBound,
      IAutoMovieGeometryError,
      IAutoMovieGarmentSolver.IBound | null
    >;
  }

  /** A run of triangles in the original order of the index triples. */
  export interface IPanel {
    /**
     * Zero-based number of the first triangle.
     *
     * @type uint32
     */
    readonly from: number;

    /**
     * Number of triangles. No triangle belongs to two runs.
     *
     * @type uint32
     * @minimum 1
     */
    readonly count: number;

    /** Material of the run, including its response to contact. */
    readonly fabric: IAutoMovieGarmentFabric;
  }

  /** A sewn garment on the neutral skin, by its particles. */
  export interface ICarried extends ISurface {
    /** Material of the sewn layer, including its response to contact. */
    readonly fabric: IAutoMovieGarmentFabric;

    /**
     * Runs of triangles with a fabric of their own. Every other triangle
     * uses the layer's fabric. Absent, the whole layer uses one fabric.
     */
    readonly panels?: readonly IAutoMovieGarmentSolver.IPanel[];

    /**
     * Maximum movement in metres for a settled pose. Absent, one
     * thousandth of the thickness of the layer's fabric.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance?: number;

    /**
     * Metres in pattern axes, one place per corner in the order of
     * `indices`. A different count gives a finding and the rest shape
     * supplies the measurements. Two triangles sharing a particle edge
     * at identical flat places for both endpoints in the same chart form
     * one piece there. Their third corners must be on opposite sides of
     * that edge, in either corner order. A whole piece may be reflected.
     * A finding identifies triangles reversed against the majority in
     * a piece. With equal counts it identifies the clockwise triangles.
     * A triangle with zero or unrepresentable
     * area is reported and contributes neither mass nor resistance.
     * The binding remains usable beside these findings.
     */
    readonly flat: readonly IAutoMovieVector2[];

    /**
     * Pattern chart identifier per triangle in index triple order.
     * Different identifiers separate sewn pieces even at identical local
     * coordinates. Without identifiers only the flat places distinguish
     * pieces along a shared edge. A different count from the triangles
     * gives a finding and the binding ignores the identifiers.
     */
    readonly charts?: readonly string[];

    /**
     * Unit warp direction of each triangle in flat pattern axes, as x, y, 0 in
     * face order, including panels with their own fabric. Absent, the sheet
     * solver infers the direction from the rest shape.
     */
    readonly thread?: Float64Array;

    /** Greatest admitted extension of the fabric over the flat pattern. */
    readonly stretch: number;

    /**
     * Restrict which faces may carry specified particles. Particle numbers
     * index XYZ triples in this surface. Face numbers index the original
     * triangle triples of the neutral surface given to prepareCarrying.
     * A particle in several groups may use the union of their faces.
     * Repeated references have no further effect. The full surface still
     * participates in clearance. The nearest eligible middle surface
     * carries the particle even where thickness varies. An omitted or
     * empty list and unlisted particles use ordinary selection. Unknown
     * references and groups without usable faces give findings. Valid
     * references still count. If a listed particle has no usable face
     * across all its groups, binding returns a null value.
     */
    readonly carriers?: readonly {
      readonly particles: readonly number[];
      readonly faces: readonly number[];
    }[];

    /** Both ends of the supported runs and all particles held within their stated depth. */
    readonly held: readonly number[];

    /** Pairs of particles that a button or a stitch holds together. */
    readonly ties: readonly (readonly [number, number])[];

    /** Distance in metres that it keeps from the skin. */
    readonly clearance: number;

    /** The garments beneath it as they are worn on the neutral skin. */
    readonly under: readonly IObstacle[];
  }

  /** Outward triangles over XYZ metres. */
  export interface ISurface {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;

    /**
     * Which corners share a normal and a boundary in distance and clearance
     * queries. Equal coordinates share a corner unless the caller supplies
     * indices of physical vertices. Carrying always reads physical indices.
     */
    readonly incidence?: "indices" | "positions";

    /** Thickness of the cloth at each face. Absent: a surface without thickness. */
    readonly thickness?: IThickness;
  }

  /** A frozen layer below the proposed one. */
  export interface IObstacle extends ISurface {
    /**
     * Required distance between the middle surfaces for their base fabrics,
     * in metres. Each face changes this by half the difference between its
     * actual and base thicknesses, retaining any additional requested gap.
     */
    readonly clearance: number;
  }
}
