import type { IAutoMovieRigLooseMatter } from "./IAutoMovieRigLooseMatter";

/** A sheet of triangles. */
export interface IAutoMovieRigLooseSheet extends IAutoMovieRigLooseMatter {
  /** The variant. */
  readonly type: "sheet";

  /** Three point numbers for each triangle. */
  readonly triangles: Uint32Array;

  /**
   * Pairs of distinct point numbers, two per tie. Each pair keeps the distance
   * it has in `rest`, in compression as well as in tension. The points keep
   * their own triangles and may turn around each other. Absent, no ties.
   */
  readonly ties?: Uint32Array;

  /**
   * Shape of each triangle without strain, laid flat: x and y of its three corners in
   * turn, metres, six numbers for each triangle, either way around. It is for a sheet
   * joined from flat pieces, whose points at a seam lie in several of them. `rest`
   * then tells only where the points begin, every edge between two triangles that `folds`
   * does not name is flat at rest, and the mass counts by the flat area. Absent, no triangle and no edge is
   * strained where `rest` puts it.
   */
  readonly flat?: Float64Array;

  /**
   * Edges at which it rests folded, such as a pressed pleat, a crease of paper or the lines
   * of a map. The angle counts in place of that which `flat` or `rest` gives the edge.
   * Absent, none.
   */
  readonly folds?: readonly IAutoMovieRigLooseSheet.IFold[];

  /**
   * Thickness, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly thickness: number;

  /**
   * Mass, kilograms per square metre, without that which its `carries` state by themselves.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * Resistance to stretching along the first thread, newtons per metre of width.
   * `null` cannot be stretched.
   *
   * @exclusiveMinimum 0
   */
  readonly stretch: number | null;

  /**
   * The same across the first thread. Absent, it equals `stretch`. It needs
   * `thread`, because a sheet without one is alike in all directions.
   *
   * @exclusiveMinimum 0
   */
  readonly across?: number | null;

  /**
   * Resistance to shearing, newtons per metre of width. `null` keeps the angle
   * between the threads.
   *
   * @minimum 0
   */
  readonly shear: number | null;

  /**
   * Resistance to bending, newton metres.
   *
   * @minimum 0
   */
  readonly bend: number;

  /**
   * Pressure inside a closed sheet above that outside, pascals. Absent, none.
   */
  readonly pressure?: number;

  /**
   * Direction of the first thread of each triangle at rest, as x, y, z in turn,
   * for cloth that stretches along its threads and shears across them. Absent, it
   * is alike in all directions, and `shear` must fit `stretch` as it does in even
   * matter: from a third to a half of it, and `null` with `null` alone. With `flat`
   * it lies in the axes of the flat triangle, with z of 0.
   */
  readonly thread?: Float64Array;

  /**
   * Ids of loose sheets of the rig that lie below this one. Without it an overlap at
   * the start pushes nothing, and a finding names both sheets.
   */
  readonly over?: readonly string[];

  /**
   * Share of its area that is open, as in a net. What is smaller than a mesh is not
   * told apart from the rest. Absent, 0.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly open?: number;

  /**
   * Runs of triangles of other matter, such as a lined front or a cuff. A triangle in none
   * of them has the numbers of the sheet. Between two runs each triangle counts with its own.
   */
  readonly panels?: readonly IAutoMovieRigLooseSheet.IPanel[];
}
export namespace IAutoMovieRigLooseSheet {
  /** Edges that rest at one angle. */
  export interface IFold {
    /** Numbers of both ends of each edge in turn. Two triangles meet at each of them. */
    readonly edges: Uint32Array;

    /**
     * How far both triangles rest turned out of one plane. A positive angle turns those
     * sides together from which their corners run counterclockwise, and 180 lays one on the
     * other. Where the triangles run in different ways, that of the lower number counts.
     *
     * @minimum -180
     * @maximum 180
     */
    readonly degrees: number;
  }

  /** A run of triangles whose matter differs. Each number that is absent is that of the sheet. */
  export interface IPanel {
    /**
     * Number of its first triangle.
     *
     * @type uint32
     */
    readonly from: number;

    /**
     * How many triangles it has. No triangle belongs to two runs.
     *
     * @type uint32
     * @minimum 1
     */
    readonly count: number;

    /** Id of a material of the rig. */
    readonly material?: string;

    /**
     * Dimensionless coefficient of friction under load. Zero permits free
     * sliding. Absent, the contact law supplies the coefficient.
     *
     * @minimum 0
     */
    readonly friction?: number;

    /**
     * Seconds by which its stress runs ahead of its strain, as `retardation` of the sheet
     * states it.
     *
     * @minimum 0
     */
    readonly retardation?: number;

    /**
     * Thickness, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly thickness?: number;

    /**
     * Mass, kilograms per square metre.
     *
     * @exclusiveMinimum 0
     */
    readonly density?: number;

    /**
     * Resistance to stretching, as `stretch` of the sheet states it.
     *
     * @exclusiveMinimum 0
     */
    readonly stretch?: number | null;

    /**
     * The same across the first thread. Where the sheet states none either, it equals
     * `stretch` of the run.
     *
     * @exclusiveMinimum 0
     */
    readonly across?: number | null;

    /**
     * Resistance to shearing, newtons per metre of width.
     *
     * @minimum 0
     */
    readonly shear?: number | null;

    /**
     * Resistance to bending, newton metres.
     *
     * @minimum 0
     */
    readonly bend?: number;
  }
}
